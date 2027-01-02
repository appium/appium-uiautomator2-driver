import type {Uiautomator2DriverCaps} from './types.js';

/**
 * Runs the session capability checks that the constraints cannot express.
 *
 * @param caps - The selected capabilities, without vendor prefixes
 * @throws {Error} If `systemPort` and `mjpegServerPort` are set to the same port
 */
export function validateSessionCapabilities(caps: Uiautomator2DriverCaps): void {
  const {systemPort, mjpegServerPort} = caps;
  if (systemPort && systemPort === mjpegServerPort) {
    throw new Error(
      `appium:systemPort and appium:mjpegServerPort must use different ports. Both were set to ${systemPort}.`,
    );
  }
}
