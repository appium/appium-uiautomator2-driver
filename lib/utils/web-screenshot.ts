import type {AppiumLogger} from '@appium/types';
import type {Chromedriver} from 'appium-chromedriver';
import {errors} from 'appium/driver.js';

import {cropBase64Image, getPngSize, stitchImages} from './image.js';

interface Size {
  width: number;
  height: number;
}

interface LayoutMetrics {
  cssContentSize?: Size;
  cssVisualViewport?: {clientWidth: number; clientHeight: number; scale?: number; zoom?: number};
}

interface PageState {
  scrollX: number;
  scrollY: number;
  innerWidth: number;
  pixelRatio: number;
}

interface TileLayout {
  /** The page size in CSS pixels */
  content: Size;
  /** Sizes of the page and of a full tile in image pixels */
  page: Size;
  tile: Size;
  /** The size of a full tile in device independent pixels */
  clip: Size;
  /** Image pixels per device independent pixel, which captures are requested in */
  density: number;
  scale: number;
}

// A bigger image may not fit into a string once base64 encoded, and takes gigabytes of memory to stitch
const MAX_IMAGE_PIXELS = 100_000_000;

/**
 * Captures the whole top-level web page, even if a frame is selected.
 * Only a view-sized area is rendered at once, so the page is captured in tiles, which are stitched.
 */
export class WebFullPageScreenshot {
  private readonly chromedriver: Chromedriver;
  private readonly log: AppiumLogger;

  constructor(chromedriver: Chromedriver, log: AppiumLogger) {
    this.chromedriver = chromedriver;
    this.log = log;
  }

  async take(): Promise<string> {
    // A tab in the background may not be rendered. ChromeDriver's screenshot commands activate it too
    await this.cdp('Page.bringToFront');
    const state = await this.readPageState();
    try {
      // Captures start at the scroll position, which is negative at the left edge of right-to-left pages.
      // Fixed elements are captured where they are, so the page is also scrolled to its top
      await this.scrollTo(-1e7, 0);
      const rows = await this.captureTiles(await this.getTileLayout(state));
      return rows.length === 1 && rows[0].length === 1 ? rows[0][0].toString('base64') : await stitchImages(rows);
    } finally {
      await this.restoreScroll(state);
    }
  }

  private async cdp<T>(cmd: string, params: Record<string, unknown> = {}): Promise<T> {
    return (await this.chromedriver.sendCommand('/goog/cdp/execute', 'POST', {cmd, params})) as T;
  }

  private async evaluate<T>(expression: string): Promise<T> {
    const {result} = await this.cdp<{result: {value: T}}>('Runtime.evaluate', {expression, returnByValue: true});
    return result.value;
  }

  private async scrollTo(left: number, top: number): Promise<void> {
    // 'instant' overrides a smooth scroll-behavior of the page
    await this.evaluate(`window.scrollTo({left: ${left}, top: ${top}, behavior: 'instant'})`);
  }

  private async restoreScroll({scrollX, scrollY}: PageState): Promise<void> {
    try {
      await this.scrollTo(scrollX, scrollY);
    } catch (e) {
      this.log.warn(`Cannot restore the scroll position of the page: ${(e as Error).message}`);
    }
  }

  private async readPageState(): Promise<PageState> {
    const [scrollX, scrollY, innerWidth, pixelRatio] = await this.evaluate<[number, number, number, number]>(
      '[window.scrollX, window.scrollY, window.innerWidth, window.devicePixelRatio]',
    );
    // These can be overwritten by page scripts
    if (![innerWidth, pixelRatio].every((value) => Number.isFinite(value) && value > 0)) {
      throw new errors.UnableToCaptureScreen(
        `Unexpected window width '${innerWidth}' or pixel ratio '${pixelRatio}' of the page`,
      );
    }
    return {scrollX, scrollY, innerWidth, pixelRatio};
  }

  private async getTileLayout({innerWidth, pixelRatio}: PageState): Promise<TileLayout> {
    const {cssContentSize: content, cssVisualViewport: viewport} =
      await this.cdp<LayoutMetrics>('Page.getLayoutMetrics');
    if (!content || !viewport) {
      throw new errors.UnableToCaptureScreen(
        'Full-page screenshots are not supported by this web view. Consider upgrading it',
      );
    }
    // Device independent pixels differ from CSS ones by the page zoom
    const zoom = viewport.zoom || 1;
    const pinch = viewport.scale || 1;
    // The size of the view does not depend on the pinch zoom
    const viewWidth = viewport.clientWidth * pinch * zoom;
    const viewHeight = viewport.clientHeight * pinch * zoom;
    // Captures ignore the pinch zoom, so a zoomed out page is scaled down as on the screen.
    // Web views do not report such zoom, thus it is derived from the window width.
    const scale = Math.min(1, viewWidth / (innerWidth * zoom));
    // The pixel ratio includes the page zoom already
    const density = (scale * pixelRatio) / zoom;
    // Chromium before 156 drops the fraction of a clip size, so only whole sizes are requested.
    // The addend compensates floating point errors, which floor() would turn into a lost pixel
    const clip = {width: Math.floor(viewWidth / scale + 1e-6), height: Math.floor(viewHeight / scale + 1e-6)};
    // Tiles are laid out in whole image pixels, so that rounding of their sizes does not accumulate
    const page = {
      width: Math.round(content.width * zoom * density),
      height: Math.round(content.height * zoom * density),
    };
    const tile = {width: Math.round(clip.width * density), height: Math.round(clip.height * density)};
    if (!tile.width || !tile.height) {
      throw new errors.UnableToCaptureScreen(`Unexpected pixel ratio '${pixelRatio}' of the page`);
    }
    this.assertImageSize(page.width * page.height, content);
    return {content, page, tile, clip, density, scale};
  }

  /** Returns PNG tiles, row by row. They are kept decoded from base64 to save memory */
  private async captureTiles(layout: TileLayout): Promise<Buffer[][]> {
    const {page, tile} = layout;
    const rows: Buffer[][] = [];
    for (let y = 0; y < page.height; y += tile.height) {
      const row: Buffer[] = [];
      for (let x = 0; x < page.width; x += tile.width) {
        row.push(await this.captureTile(layout, x, y));
      }
      rows.push(row);
    }
    return rows;
  }

  /** Captures the tile, whose top left corner is at the given image pixel */
  private async captureTile({page, tile, clip, density, scale}: TileLayout, x: number, y: number): Promise<Buffer> {
    const size = {width: Math.min(tile.width, page.width - x), height: Math.min(tile.height, page.height - y)};
    const region = {
      x: x / density,
      y: y / density,
      width: Math.min(clip.width, Math.ceil(size.width / density - 1e-6)),
      height: Math.min(clip.height, Math.ceil(size.height / density - 1e-6)),
      scale,
    };
    const {data} = await this.cdp<{data: string}>('Page.captureScreenshot', {
      captureBeyondViewport: true,
      clip: region,
    });
    const captured = getPngSize(data);
    // The page can lie about its pixel ratio, which makes the layout wrong
    if (
      Math.abs(captured.width - region.width * density) > 1 ||
      Math.abs(captured.height - region.height * density) > 1
    ) {
      throw new errors.UnableToCaptureScreen(
        `Unexpected pixel ratio of the page: captured ${captured.width}x${captured.height} pixels`,
      );
    }
    // A clip of a whole size may cover more than the tile
    if (captured.width <= size.width && captured.height <= size.height) {
      return Buffer.from(data, 'base64');
    }
    const cropped = await cropBase64Image(data, {
      left: 0,
      top: 0,
      width: Math.min(size.width, captured.width),
      height: Math.min(size.height, captured.height),
    });
    return Buffer.from(cropped, 'base64');
  }

  private assertImageSize(pixels: number, content: Size): void {
    if (pixels > MAX_IMAGE_PIXELS) {
      throw new errors.UnableToCaptureScreen(
        `The page of ${content.width}x${content.height} CSS pixels is too large for a full-page screenshot`,
      );
    }
  }
}
