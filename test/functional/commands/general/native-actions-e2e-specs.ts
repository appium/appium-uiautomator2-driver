import assert from 'node:assert/strict';
import {afterEach, describe, it} from 'node:test';

import {amendCapabilities, APIDEMOS_CAPS, APIDEMOS_PACKAGE} from '../../desired.js';
import {deleteSession, initSession} from '../../helpers/session.js';

interface Report {
  revision: number;
  events: {action: string; source: number}[];
}

describe('native pointer conversion', function () {
  afterEach(deleteSession);

  for (const {name, native, source} of [
    {name: 'converts mouse input to touch by default', native: false, source: 0x1002}, // SOURCE_TOUCHSCREEN
    {name: 'preserves mouse input with useNativePointerTypes', native: true, source: 0x2002}, // SOURCE_MOUSE
  ]) {
    it(name, async function () {
      const driver = await initSession(
        amendCapabilities(APIDEMOS_CAPS, {
          'appium:appActivity': '.view.InputEvents',
          ...(native && {'appium:useNativePointerTypes': true}),
          ...(process.env.ANDROID_SERIAL && {'appium:udid': process.env.ANDROID_SERIAL}),
          'appium:skipServerInstallation': process.env.APPIUM_SKIP_SERVER_INSTALLATION === 'true',
        }),
      );
      const element = (id: string) => driver.$(`id=${APIDEMOS_PACKAGE}:id/${id}`);
      const snapshot = async () => JSON.parse(await element('event_history').getText()) as Report;
      const {revision} = await snapshot();
      const rect = await driver.getElementRect((await element('input_check')).elementId);
      await driver.performActions([
        {
          type: 'pointer',
          id: 'mouse',
          parameters: {pointerType: 'mouse'},
          actions: [
            {
              type: 'pointerMove',
              duration: 0,
              x: Math.floor(rect.x + rect.width / 2),
              y: Math.floor(rect.y + rect.height / 2),
            },
            {type: 'pointerDown', button: 0},
          ],
        },
      ]);
      await driver.releaseActions();

      // The recorder publishes the new snapshot asynchronously after the click.
      await element('input_read').click();
      const {events} = await driver.waitUntil(async () => {
        const report = await snapshot();
        return report.revision > revision && report;
      });
      assert.deepEqual(
        events.map((event) => [event.action, event.source]),
        [
          ['ACTION_DOWN', source],
          ['ACTION_UP', source],
        ],
      );
    });
  }
});
