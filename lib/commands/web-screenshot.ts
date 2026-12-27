import type {AppiumLogger} from '@appium/types';
import type {Chromedriver} from 'appium-chromedriver';

import {getPngSize, stitchBase64Images} from '../utils/index.js';

interface LayoutMetrics {
  cssContentSize?: {width: number; height: number};
  cssVisualViewport?: {clientWidth: number; clientHeight: number; scale?: number; zoom?: number};
}

// A bigger image may not fit into a string once base64 encoded, and takes gigabytes of memory to stitch
const MAX_IMAGE_PIXELS = 100_000_000;

/**
 * Captures the whole top-level web page, even if a frame is selected.
 * Only a view-sized area is rendered at once, so the page is captured in tiles, which are stitched.
 */
export async function takeWebFullPageScreenshot(chromedriver: Chromedriver, log: AppiumLogger): Promise<string> {
  const cdp = async <T>(cmd: string, params: Record<string, unknown> = {}): Promise<T> =>
    (await chromedriver.sendCommand('/goog/cdp/execute', 'POST', {cmd, params})) as T;
  const evaluate = async <T>(expression: string): Promise<T> =>
    (await cdp<{result: {value: T}}>('Runtime.evaluate', {expression, returnByValue: true})).result.value;
  // 'instant' overrides a smooth scroll-behavior of the page
  const scrollTo = async (left: number, top: number) =>
    await evaluate(`window.scrollTo({left: ${left}, top: ${top}, behavior: 'instant'})`);

  // A tab in the background may not be rendered. ChromeDriver's screenshot commands activate it too
  await cdp('Page.bringToFront');
  const [scrollX, scrollY, innerWidth, pixelRatio] = await evaluate<[number, number, number, number]>(
    '[window.scrollX, window.scrollY, window.innerWidth, window.devicePixelRatio]',
  );
  // These can be overwritten by page scripts
  if (![innerWidth, pixelRatio].every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error(`Unexpected window width '${innerWidth}' or pixel ratio '${pixelRatio}' of the page`);
  }
  try {
    // Captures start at the scroll position, which is negative at the left edge of right-to-left pages.
    // Fixed elements are captured where they are, so the page is also scrolled to its top
    await scrollTo(-1e7, 0);
    const {cssContentSize: content, cssVisualViewport: viewport} = await cdp<LayoutMetrics>('Page.getLayoutMetrics');
    if (!content || !viewport) {
      throw new Error('Full-page screenshots are not supported by this web view. Consider upgrading it');
    }
    // Captures are requested in device independent pixels, which differ from CSS ones by the page zoom
    const zoom = viewport.zoom || 1;
    const pinch = viewport.scale || 1;
    const width = content.width * zoom;
    const height = content.height * zoom;
    // The size of the view does not depend on the pinch zoom
    const viewWidth = viewport.clientWidth * pinch * zoom;
    // Captures ignore the pinch zoom, so a zoomed out page is scaled down as on the screen.
    // Web views do not report such zoom, thus it is derived from the window width.
    const scale = Math.min(1, viewWidth / (innerWidth * zoom));
    // The pixel ratio includes the page zoom already
    const pixels = content.width * content.height * (scale * pixelRatio) ** 2;
    const tooLarge = () =>
      new Error(`The page of ${content.width}x${content.height} CSS pixels is too large for a full-page screenshot`);
    if (pixels > MAX_IMAGE_PIXELS) {
      throw tooLarge();
    }
    // the addend compensates floating point errors, which floor() would turn into a lost pixel
    const tileWidth = Math.floor(viewWidth / scale + 1e-6);
    const tileHeight = Math.floor((viewport.clientHeight * pinch * zoom) / scale + 1e-6);
    const rows: string[][] = [];
    let capturedPixels = 0;
    for (let y = 0; y < height; y += tileHeight) {
      const row: string[] = [];
      for (let x = 0; x < width; x += tileWidth) {
        const clip = {
          x,
          y,
          width: Math.min(tileWidth, width - x),
          height: Math.min(tileHeight, height - y),
          scale,
        };
        const {data} = await cdp<{data: string}>('Page.captureScreenshot', {captureBeyondViewport: true, clip});
        // The page may not be what it reports, so the real size is checked too
        const size = getPngSize(data);
        capturedPixels += size.width * size.height;
        if (capturedPixels > MAX_IMAGE_PIXELS) {
          throw tooLarge();
        }
        row.push(data);
      }
      rows.push(row);
    }
    return rows.length === 1 && rows[0].length === 1 ? rows[0][0] : await stitchBase64Images(rows);
  } finally {
    try {
      await scrollTo(scrollX, scrollY);
    } catch (e) {
      log.warn(`Cannot restore the scroll position of the page: ${(e as Error).message}`);
    }
  }
}
