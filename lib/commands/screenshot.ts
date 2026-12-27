import type {AppiumLogger, StringRecord} from '@appium/types';
import {util} from 'appium/support.js';

import type {AndroidUiautomator2Driver} from '../driver.js';
import {cropBase64Image, getPngSize, WebFullPageScreenshot} from '../utils/index.js';
import type {RelativeRect, Screenshot, WebScreenshotMode} from './types.js';

declare module '../driver.js' {
  interface AndroidUiautomator2Driver {
    mobileScreenshots(...args: Parameters<typeof mobileScreenshots>): ReturnType<typeof mobileScreenshots>;
    mobileViewportScreenshot(
      ...args: Parameters<typeof mobileViewportScreenshot>
    ): ReturnType<typeof mobileViewportScreenshot>;
    getScreenshot(...args: Parameters<typeof getScreenshot>): ReturnType<typeof getScreenshot>;
    getViewportScreenshot(...args: Parameters<typeof getViewportScreenshot>): ReturnType<typeof getViewportScreenshot>;
  }
}

// The value of android.view.Display.DEFAULT_DISPLAY
const DEFAULT_DISPLAY_ID = 0;

// Matches SurfaceFlinger output format:
// Physical: Display 4619827259835644672 (HWC display 0): port=0 pnpId=GGL displayName="EMU_display_0"
// Physical, without a valid EDID: Display 0 (HWC display 0): no identification data
// Virtual: Display 11529215049243506835 (Virtual display): displayName="Emulator 2D Display" uniqueId="..."
// SurfaceFlinger prints port, pnpId and displayName only for a display that reports a valid EDID, so
// displayName is optional. Otherwise the line ends with the reason, e.g. "no identification data".
const DISPLAY_PATTERN =
  /^Display\s+(\d+)\s+\((?:HWC\s+display\s+(\d+)|Virtual\s+display)\):(?:.*?displayName="([^"]*)")?/gm;

export const WEB_SCREENSHOT_MODE_SETTING = 'webScreenshotMode';
export const DEFAULT_WEB_SCREENSHOT_MODE: WebScreenshotMode = 'viewport';
const FULL_PAGE_MODE: WebScreenshotMode = 'full-page';
const WEB_SCREENSHOT_MODES: readonly string[] = [DEFAULT_WEB_SCREENSHOT_MODE, FULL_PAGE_MODE];

/**
 * Parses SurfaceFlinger display output to extract display information.
 * @param displaysInfo - The raw output from `adb shell dumpsys SurfaceFlinger --display-id`
 * @returns A record mapping display IDs to their information (without payload)
 */
export function parseSurfaceFlingerDisplays(displaysInfo: string): Record<string, Partial<Screenshot>> {
  const infos: Record<string, Partial<Screenshot>> = {};
  const lines = displaysInfo.split('\n');

  for (const line of lines) {
    let match: RegExpExecArray | null;

    // Try to match display header line
    if ((match = DISPLAY_PATTERN.exec(line))) {
      const [, matchedDisplayId, hwcId, displayName] = match; // Skip match[0] (full match), then Display ID, HWC ID (optional), Display name

      // Determine if default: HWC display 0 is default, or first physical display if no HWC info
      const isDefault =
        hwcId !== undefined ? hwcId === '0' : !line.includes('Virtual') && Object.keys(infos).length === 0;

      infos[matchedDisplayId] = {
        id: matchedDisplayId,
        isDefault,
        name: displayName || undefined,
      };

      // Reset regex lastIndex for next iteration
      DISPLAY_PATTERN.lastIndex = 0;
    }
  }

  return infos;
}

/**
 * Takes a screenshot of the current viewport
 */
export async function mobileViewportScreenshot(this: AndroidUiautomator2Driver): Promise<string> {
  return await this.getViewportScreenshot();
}

/**
 * Gets a screenshot of the current viewport
 */
export async function getViewportScreenshot(this: AndroidUiautomator2Driver): Promise<string> {
  const screenshot = await takeDeviceScreenshot.bind(this)();
  const rect = await this.getViewPortRect();
  if (!this.mjpegStream || isCustomDisplaySelected(this)) {
    return await cropBase64Image(screenshot, rect);
  }

  // Frames of an MJPEG stream are usually scaled down (see the mjpegScalingFactor setting)
  const frameRect = scaleRectToImage(rect, screenshot);
  if (frameRect) {
    return await cropBase64Image(screenshot, frameRect);
  }
  this.log.warn(
    'The last frame of the MJPEG stream does not have the proportions of the screen, ' +
      'so the viewport cannot be found there. Falling back to the regular screenshot.',
  );
  return await cropBase64Image(await takeServerScreenshot.bind(this)(), rect);
}

/**
 * Gets a screenshot of the current screen, or of the whole web page if the `webScreenshotMode`
 * setting requires so and a web context is active
 */
export async function getScreenshot(this: AndroidUiautomator2Driver): Promise<string> {
  if (this.chromedriver && isFullPageWebScreenshot(this)) {
    return await new WebFullPageScreenshot(this.chromedriver, this.log).take();
  }
  return await takeDeviceScreenshot.bind(this)();
}

/**
 * Whether screenshots must include the whole web page. `appium:nativeWebScreenshot` disables this.
 */
export function isFullPageWebScreenshot(driver: AndroidUiautomator2Driver): boolean {
  const mode = driver.settings.getSettings()[WEB_SCREENSHOT_MODE_SETTING];
  return !!driver.chromedriver && !driver.opts.nativeWebScreenshot && String(mode).toLowerCase() === FULL_PAGE_MODE;
}

/**
 * Warns about a value of the `webScreenshotMode` setting, which is not supported
 */
export function validateWebScreenshotMode(value: unknown, log: AppiumLogger): void {
  if (!WEB_SCREENSHOT_MODES.includes(String(value).toLowerCase())) {
    log.warn(
      `Unknown ${WEB_SCREENSHOT_MODE_SETTING} value '${String(value)}'. ` +
        `Supported values are: ${WEB_SCREENSHOT_MODES.join(', ')}`,
    );
  }
}

/**
 * Retrieves screenshots of each display available to Android.
 * This functionality is only supported since Android 10.
 * @param displayId - Android display identifier to take a screenshot for.
 * If not provided then screenshots of all displays are going to be returned.
 * If no matches were found then an error is thrown.
 */
export async function mobileScreenshots(
  this: AndroidUiautomator2Driver,
  displayId?: number | string,
): Promise<StringRecord<Screenshot>> {
  const displaysInfo = await this.adb.shell(['dumpsys', 'SurfaceFlinger', '--display-id']);
  const infos = parseSurfaceFlingerDisplays(displaysInfo);
  if (util.isEmpty(infos)) {
    this.log.debug(displaysInfo);
    throw new Error('Cannot determine the information about connected Android displays');
  }
  this.log.info(`Parsed Android display infos: ${JSON.stringify(infos)}`);

  const toB64Screenshot = async (dispId: string): Promise<string> =>
    (await this.adb.takeScreenshot(dispId)).toString('base64');

  const displayIdStr: string | null = displayId == null || displayId === '' ? null : String(displayId);

  if (displayIdStr) {
    if (!infos[displayIdStr]) {
      throw new Error(
        `The provided display identifier '${displayId}' is not known. ` +
          `Only the following displays have been detected: ${JSON.stringify(infos)}`,
      );
    }
    return {
      [displayIdStr]: {
        ...infos[displayIdStr],
        payload: await toB64Screenshot(displayIdStr),
      } as Screenshot,
    };
  }

  const allInfos = Object.values(infos).filter((info): info is Partial<Screenshot> & {id: string} => !!info?.id);
  const screenshots = await Promise.all(allInfos.map((info) => toB64Screenshot(info.id)));
  for (let i = 0; i < allInfos.length; i++) {
    const info = allInfos[i];
    const payload = screenshots[i];
    if (info && payload) {
      info.payload = payload;
    }
  }
  return infos as StringRecord<Screenshot>;
}

async function takeDeviceScreenshot(this: AndroidUiautomator2Driver): Promise<string> {
  if (this.mjpegStream && isCustomDisplaySelected(this)) {
    this.log.debug(
      'Not using the MJPEG stream for the screenshot, because it shows the default display ' +
        'and the currentDisplayId setting selects another one',
    );
  } else if (this.mjpegStream) {
    const data = await this.mjpegStream.lastChunkPNGBase64();
    if (data) {
      return data;
    }
    this.log.warn(
      'Tried to get screenshot from active MJPEG stream, but there ' +
        'was no data yet. Falling back to regular screenshot methods.',
    );
  }
  return await takeServerScreenshot.bind(this)();
}

/**
 * The MJPEG server on the device always streams the default display.
 * The display id `-1` resets the setting to the default display.
 */
function isCustomDisplaySelected(driver: AndroidUiautomator2Driver): boolean {
  const {currentDisplayId} = driver.settings.getSettings() as StringRecord;
  return Number(currentDisplayId ?? DEFAULT_DISPLAY_ID) > DEFAULT_DISPLAY_ID;
}

async function takeServerScreenshot(this: AndroidUiautomator2Driver): Promise<string> {
  return String(await this.uiautomator2.jwproxy.command('/screenshot', 'GET'));
}

/**
 * Converts the viewport rectangle from screen pixels to pixels of the given screenshot.
 * The viewport always reaches the right and the bottom edges of the screen, so these edges give the screen size.
 * @returns `null` if the screenshot does not have the proportions of the screen, e.g. it was taken before
 * the screen has been rotated, or it is padded.
 */
function scaleRectToImage(rect: RelativeRect, base64Png: string): RelativeRect | null {
  const {width, height} = getPngSize(base64Png);
  const screenWidth = rect.left + rect.width;
  const screenHeight = rect.top + rect.height;
  // Each side of a scaled image may be up to one pixel off because of rounding
  if (Math.abs(width * screenHeight - height * screenWidth) > screenWidth + screenHeight) {
    return null;
  }
  const left = Math.round((rect.left * width) / screenWidth);
  const top = Math.round((rect.top * height) / screenHeight);
  return {left, top, width: width - left, height: height - top};
}
