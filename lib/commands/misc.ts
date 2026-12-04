import type {Orientation, Rotation, StringRecord} from '@appium/types';
import {errors} from 'appium/driver.js';
import {util} from 'appium/support.js';

import type {AndroidUiautomator2Driver} from '../driver.js';

declare module '../driver.js' {
  interface AndroidUiautomator2Driver {
    getPageSource(...args: Parameters<typeof getPageSource>): ReturnType<typeof getPageSource>;
    getOrientation(...args: Parameters<typeof getOrientation>): ReturnType<typeof getOrientation>;
    setOrientation(...args: Parameters<typeof setOrientation>): ReturnType<typeof setOrientation>;
    getRotation(...args: Parameters<typeof getRotation>): ReturnType<typeof getRotation>;
    setRotation(...args: Parameters<typeof setRotation>): ReturnType<typeof setRotation>;
    mobileGetDeviceInfo(...args: Parameters<typeof mobileGetDeviceInfo>): ReturnType<typeof mobileGetDeviceInfo>;
    mobileGetDeclaredOrientation(
      ...args: Parameters<typeof mobileGetDeclaredOrientation>
    ): ReturnType<typeof mobileGetDeclaredOrientation>;
    mobileResetAccessibilityCache(
      ...args: Parameters<typeof mobileResetAccessibilityCache>
    ): ReturnType<typeof mobileResetAccessibilityCache>;
    mobileShake(...args: Parameters<typeof mobileShake>): ReturnType<typeof mobileShake>;
  }
}

/**
 * Retrieves the current page source.
 * @returns The XML page source of the current screen.
 */
export async function getPageSource(this: AndroidUiautomator2Driver): Promise<string> {
  return String(await this.uiautomator2.jwproxy.command('/source', 'GET', {}));
}

/**
 * Gets the current device orientation.
 * @returns The current device orientation ('LANDSCAPE' or 'PORTRAIT').
 */
export async function getOrientation(this: AndroidUiautomator2Driver): Promise<Orientation> {
  return (await this.uiautomator2.jwproxy.command(`/orientation`, 'GET', {})) as Orientation;
}

/**
 * Sets the device orientation.
 * @param orientation - The desired orientation ('LANDSCAPE' or 'PORTRAIT').
 */
export async function setOrientation(this: AndroidUiautomator2Driver, orientation: Orientation): Promise<void> {
  const normalizedOrientation = orientation.toUpperCase() as Orientation;
  await this.uiautomator2.jwproxy.command(`/orientation`, 'POST', {
    orientation: normalizedOrientation,
  });
}

/**
 * Gets the current device rotation.
 * @returns Object containing the current device rotation in degrees on each axis
 */
export async function getRotation(this: AndroidUiautomator2Driver): Promise<Rotation> {
  return (await this.uiautomator2.jwproxy.command(`/rotation`, 'GET', {})) as Rotation;
}

/**
 * Sets the device rotation.
 * @param x - The desired rotation in degrees on the X axis
 * @param y - The desired rotation in degrees on the Y axis
 * @param z - The desired rotation in degrees on the Z axis
 */
export async function setRotation(this: AndroidUiautomator2Driver, x: number, y: number, z: number): Promise<void> {
  await this.uiautomator2.jwproxy.command(`/rotation`, 'POST', {x, y, z});
}

/**
 * Opens the device notification shade.
 */
export async function openNotifications(this: AndroidUiautomator2Driver): Promise<void> {
  await this.uiautomator2.jwproxy.command('/appium/device/open_notifications', 'POST', {});
}

/**
 * Stops proxying to Chromedriver and restores UIA2 proxy.
 */
export function suspendChromedriverProxy(this: AndroidUiautomator2Driver): void {
  if (!this.uiautomator2?.proxyReqRes || !this.uiautomator2?.proxyCommand) {
    return;
  }

  this.chromedriver = undefined;
  this.proxyReqRes = this.uiautomator2.proxyReqRes.bind(this.uiautomator2);
  this.proxyCommand = this.uiautomator2.proxyCommand.bind(this.uiautomator2);
  this.jwpProxyActive = true;
}

/**
 * Retrieves device info via the UIA2 server.
 * @returns Device information as a string record.
 */
export async function mobileGetDeviceInfo(this: AndroidUiautomator2Driver): Promise<StringRecord> {
  return (await this.uiautomator2.jwproxy.command('/appium/device/info', 'GET')) as StringRecord;
}

/**
 * Retrieves the manifest-declared screen orientation of the current foreground activity.
 * @returns The ActivityInfo screen orientation constant name (e.g. SCREEN_ORIENTATION_PORTRAIT), or null if unknown.
 */
export async function mobileGetDeclaredOrientation(this: AndroidUiautomator2Driver): Promise<string | null> {
  return (await this.uiautomator2.jwproxy.command('/appium/device/declared_orientation', 'GET', {})) as string | null;
}

/**
 * Resets the accessibility cache on the device.
 */
export async function mobileResetAccessibilityCache(this: AndroidUiautomator2Driver): Promise<void> {
  await this.uiautomator2.jwproxy.command('/appium/reset_ax_cache', 'POST', {});
}

// The bounds proposed for the Espresso driver's mobile: shake in appium/appium-espresso-driver#1268
const MIN_SHAKE_DURATION_MS = 500;
const MAX_SHAKE_DURATION_MS = 60000;

/**
 * Shakes the emulator by swinging its accelerometer through the emulator console.
 * Real devices are not supported.
 * @param durationMs - How long the shake lasts, in milliseconds, from 500 to 60000.
 * 3000 by default (14400 on API level 30, whose images get sensor values only every 800 ms).
 * @throws {errors.UnsupportedOperationError} If the device is not an emulator.
 * @throws {errors.InvalidArgumentError} If durationMs is not an integer from 500 to 60000.
 */
export async function mobileShake(this: AndroidUiautomator2Driver, durationMs?: number): Promise<void> {
  if (!this.isEmulator()) {
    throw new errors.UnsupportedOperationError('mobile: shake is only available for emulators');
  }
  if (
    util.hasValue(durationMs) &&
    !(Number.isInteger(durationMs) && durationMs >= MIN_SHAKE_DURATION_MS && durationMs <= MAX_SHAKE_DURATION_MS)
  ) {
    throw new errors.InvalidArgumentError(
      `'durationMs' must be an integer from ${MIN_SHAKE_DURATION_MS} to ${MAX_SHAKE_DURATION_MS}, got '${durationMs}'`,
    );
  }
  await this.adb.shake(util.hasValue(durationMs) ? {durationMs} : {});
}
