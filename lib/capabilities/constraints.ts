import type {Constraints} from '@appium/types';
import {commonCapConstraints} from 'appium-android-driver';

const UIAUTOMATOR2_CONSTRAINTS = {
  ...commonCapConstraints,
  launchTimeout: {
    isNumber: true,
  },
  uiautomator2ServerLaunchTimeout: {
    isNumber: true,
  },
  uiautomator2ServerInstallTimeout: {
    isNumber: true,
  },
  uiautomator2ServerReadTimeout: {
    isNumber: true,
  },
  systemPort: {
    isNumber: true,
  },
  mjpegServerPort: {
    isNumber: true,
  },
  mjpegScreenshotUrl: {
    isString: true,
  },
  skipServerInstallation: {
    isBoolean: true,
  },
  useNativePointerTypes: {
    isBoolean: true,
  },
  disableSuppressAccessibilityService: {
    isBoolean: true,
  },
  enableAccessibilityEventsService: {
    isBoolean: true,
  },
  forceAppLaunch: {
    isBoolean: true,
  },
  shouldTerminateApp: {
    isBoolean: true,
  },
  autoLaunch: {
    isBoolean: true,
  },
} as const satisfies Constraints;

export default UIAUTOMATOR2_CONSTRAINTS;

export type Uiautomator2Constraints = typeof UIAUTOMATOR2_CONSTRAINTS;
