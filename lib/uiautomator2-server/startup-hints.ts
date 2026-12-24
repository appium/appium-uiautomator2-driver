import {SERVER_PACKAGE_ID, SERVER_TEST_PACKAGE_ID} from './packages.js';

const DOCS =
  'https://appium.github.io/appium-uiautomator2-driver/latest/troubleshooting/#instrumentation-startup-failures';

const RECOVERY =
  `Uninstall ${SERVER_TEST_PACKAGE_ID} and ${SERVER_PACKAGE_ID}, then retry with ` +
  `'appium:skipServerInstallation' set to false (the default). See ${DOCS}`;

/** Match diagnostics emitted by Android's ActivityManagerService during am instrument. */
export function getStartupHint(line: string): string | undefined {
  if (line.includes('Unable to find instrumentation info for:')) {
    return `Check that ${SERVER_TEST_PACKAGE_ID} is registered with 'adb shell pm list instrumentation'. ` + RECOVERY;
  }
  if (line.includes('Unable to find instrumentation target package:')) {
    return `Check that ${SERVER_PACKAGE_ID} is installed for the current Android user. ` + RECOVERY;
  }
  if (line.includes('does not have a signature matching the target')) {
    return `The server and test APKs must be signed with the same certificate. ${RECOVERY}`;
  }
}
