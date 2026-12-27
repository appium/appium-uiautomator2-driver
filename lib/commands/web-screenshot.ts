import type {Chromedriver} from 'appium-chromedriver';

import {stitchBase64Images} from '../utils/index.js';

interface LayoutMetrics {
  cssContentSize?: {width: number; height: number};
  cssVisualViewport?: {clientWidth: number; clientHeight: number; scale?: number};
}

/**
 * Captures the whole top-level web page, even if a frame is selected.
 * Only a view-sized area is rendered at once, so the page is captured in tiles, which are stitched.
 */
export async function takeWebFullPageScreenshot(chromedriver: Chromedriver): Promise<string> {
  const cdp = async <T>(cmd: string, params: Record<string, unknown> = {}): Promise<T> =>
    (await chromedriver.sendCommand('/goog/cdp/execute', 'POST', {cmd, params})) as T;
  const evaluate = async <T>(expression: string): Promise<T> =>
    (await cdp<{result: {value: T}}>('Runtime.evaluate', {expression, returnByValue: true})).result.value;
  // 'instant' overrides a smooth scroll-behavior of the page
  const scrollTo = async (left: number, top: number) =>
    await evaluate(`window.scrollTo({left: ${left}, top: ${top}, behavior: 'instant'})`);

  const [scrollX, scrollY, innerWidth] = await evaluate<[number, number, number]>(
    '[window.scrollX, window.scrollY, window.innerWidth]',
  );
  // Fixed elements are captured where they are, so they must be at the top of the page
  await scrollTo(0, 0);
  try {
    const {cssContentSize: content, cssVisualViewport: viewport} = await cdp<LayoutMetrics>('Page.getLayoutMetrics');
    if (!content || !viewport) {
      throw new Error('Full-page screenshots are not supported by this web view. Consider upgrading it');
    }
    // The size of the view does not depend on the page zoom
    const zoom = viewport.scale || 1;
    const viewWidth = viewport.clientWidth * zoom;
    // Captures ignore the zoom, so a zoomed out page is scaled down as on the screen.
    // Web views do not report such zoom, thus it is derived from the window width.
    const scale = Math.min(1, viewWidth / innerWidth);
    // the addend compensates floating point errors, which floor() would turn into a lost pixel
    const tileWidth = Math.floor(viewWidth / scale + 1e-6);
    const tileHeight = Math.floor((viewport.clientHeight * zoom) / scale + 1e-6);
    const rows: string[][] = [];
    for (let y = 0; y < content.height; y += tileHeight) {
      const row: string[] = [];
      for (let x = 0; x < content.width; x += tileWidth) {
        const clip = {
          x,
          y,
          width: Math.min(tileWidth, content.width - x),
          height: Math.min(tileHeight, content.height - y),
          scale,
        };
        const {data} = await cdp<{data: string}>('Page.captureScreenshot', {captureBeyondViewport: true, clip});
        row.push(data);
      }
      rows.push(row);
    }
    return await stitchBase64Images(rows);
  } finally {
    await scrollTo(scrollX, scrollY);
  }
}
