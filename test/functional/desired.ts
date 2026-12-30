import os from 'node:os';
import path from 'node:path';

import type {StringRecord} from '@appium/types';
import type {Capabilities} from '@wdio/types';

const uiautomator2ServerLaunchTimeout = process.env.CI ? 60000 : 20000;
const uiautomator2ServerInstallTimeout = process.env.CI ? 120000 : 20000;

const ADB_EXEC_TIMEOUT = process.env.CI ? 60000 : 20000;

// ApiDemos APK URL from GitHub releases
const API_DEMOS_APK_URL =
  'https://github.com/appium/appium-android/releases/download/android-apidemos@6.2.0/ApiDemos-debug.apk';

// ApiDemos package and activity constants
export const APIDEMOS_PACKAGE = 'io.appium.android.apis';
export const APIDEMOS_MAIN_ACTIVITY = '.ApiDemos';
export const APIDEMOS_SCROLL_ACTIVITY = '.view.ScrollView2';
export const APIDEMOS_TEXTFIELDS_ACTIVITY = '.view.TextFields';
export const APIDEMOS_KEYEVENT_ACTIVITY = '.text.KeyEventText';

export function amendCapabilities(
  baseCaps: Capabilities.W3CCapabilities,
  ...newCaps: StringRecord[]
): Capabilities.W3CCapabilities {
  return deepFreeze({
    alwaysMatch: structuredClone(Object.assign({}, baseCaps.alwaysMatch, ...newCaps)),
    firstMatch: [{}],
  });
}

function deepFreeze<T>(object: T): T {
  const propNames = Object.getOwnPropertyNames(object);
  for (const name of propNames) {
    const value = (object as any)[name];
    if (value && typeof value === 'object') {
      deepFreeze(value);
    }
  }
  return Object.freeze(object);
}

export const GENERIC_CAPS = deepFreeze({
  firstMatch: [{}],
  alwaysMatch: {
    'appium:deviceName': 'Android',
    platformName: 'Android',
    'appium:uiautomator2ServerLaunchTimeout': uiautomator2ServerLaunchTimeout,
    'appium:uiautomator2ServerInstallTimeout': uiautomator2ServerInstallTimeout,
    'appium:automationName': 'uiautomator2',
    'appium:adbExecTimeout': ADB_EXEC_TIMEOUT,
    'appium:ignoreHiddenApiPolicyError': true,
  },
});

export const APIDEMOS_CAPS = amendCapabilities(GENERIC_CAPS, {
  'appium:app': API_DEMOS_APK_URL,
  'appium:appPackage': APIDEMOS_PACKAGE,
  'appium:appActivity': APIDEMOS_MAIN_ACTIVITY,
  'appium:disableWindowAnimation': true,
});

export const SCROLL_CAPS = amendCapabilities(GENERIC_CAPS, {
  'appium:app': API_DEMOS_APK_URL,
  'appium:appPackage': APIDEMOS_PACKAGE,
  'appium:appActivity': APIDEMOS_SCROLL_ACTIVITY,
});

export const CHROMEDRIVER_EXECUTABLE_DIR = path.join(os.tmpdir(), 'appium-uiautomator2-chromedrivers');

export const BROWSER_CAPS = amendCapabilities(GENERIC_CAPS, {
  browserName: 'Chrome',
  // Frozen caps cannot be mutated when webdriver opts into WebDriver Bidi by default.
  'wdio:enforceWebDriverClassic': true,
  'appium:chromedriverExecutableDir': CHROMEDRIVER_EXECUTABLE_DIR,
});

export const SETTINGS_CAPS = amendCapabilities(GENERIC_CAPS, {
  'appium:appPackage': 'com.android.settings',
  'appium:appActivity': '.Settings',
});
