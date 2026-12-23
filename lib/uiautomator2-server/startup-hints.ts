import {SERVER_PACKAGE_ID, SERVER_TEST_PACKAGE_ID} from './packages.js';

const DOCS =
  'https://appium.github.io/appium-uiautomator2-driver/latest/troubleshooting/#instrumentation-startup-failures';

/** Match diagnostics emitted by Android's ActivityManagerService during am instrument. */
export function getStartupHint(line: string): string | undefined {
  if (line.includes('Unable to find instrumentation info for:')) {
    return (
      `Check that ${SERVER_TEST_PACKAGE_ID} is registered with 'adb shell pm list instrumentation'. ` +
      `Set 'appium:skipServerInstallation' to false to let the driver install the runner. See ${DOCS}`
    );
  }
  if (line.includes('Unable to find instrumentation target package:')) {
    return (
      `Check that ${SERVER_PACKAGE_ID} is installed for the current Android user. ` +
      `Set 'appium:skipServerInstallation' to false to let the driver install the server. See ${DOCS}`
    );
  }
  if (/does(?: not|n't) have a signature matching the target/.test(line)) {
    return `Install ${SERVER_TEST_PACKAGE_ID} and ${SERVER_PACKAGE_ID} signed with the same certificate. See ${DOCS}`;
  }
}
