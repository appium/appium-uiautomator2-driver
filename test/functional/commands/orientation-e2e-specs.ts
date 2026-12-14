import assert from 'node:assert/strict';
import {describe, it, before, after, afterEach} from 'node:test';

import {waitForCondition} from 'asyncbox';
import type {Browser} from 'webdriverio';

import {APIDEMOS_CAPS, amendCapabilities} from '../desired.js';
import {isCi} from '../helpers/ci-e2e.js';
import {initSession, deleteSession} from '../helpers/session.js';

describe('apidemo - orientation -', function () {
  let driver: Browser;

  describe('initial -', {skip: isCi()}, function () {
    afterEach(async function () {
      await driver.setOrientation('PORTRAIT');
      await deleteSession();
    });
    it('should have landscape orientation if requested', async function () {
      driver = await initSession(
        amendCapabilities(APIDEMOS_CAPS, {
          'appium:appActivity': '.view.TextFields',
          'appium:orientation': 'LANDSCAPE',
        }),
      );
      assert.strictEqual(await driver.getOrientation(), 'LANDSCAPE');
    });
    it('should have portrait orientation if nothing requested', async function () {
      driver = await initSession(
        amendCapabilities(APIDEMOS_CAPS, {
          'appium:appActivity': '.view.TextFields',
        }),
      );
      assert.strictEqual(await driver.getOrientation(), 'PORTRAIT');
    });
  });
  describe('setting -', function () {
    const orientationSettleOpts = {waitMs: 15000, intervalMs: 250};

    async function waitForOrientation(expected: string): Promise<void> {
      await waitForCondition(
        async () => {
          try {
            return (await driver.getOrientation()) === expected;
          } catch {
            return false;
          }
        },
        {
          ...orientationSettleOpts,
          error: `Timed out waiting for orientation ${expected}`,
        },
      );
    }

    before(async function () {
      driver = await initSession(
        amendCapabilities(APIDEMOS_CAPS, {
          'appium:appActivity': '.view.TextFields',
        }),
      );
    });
    after(async function () {
      await deleteSession();
    });
    it('should rotate the screen and accept a repeated orientation', async function () {
      await driver.setOrientation('PORTRAIT');
      await waitForOrientation('PORTRAIT');
      await driver.setOrientation('LANDSCAPE');
      await waitForOrientation('LANDSCAPE');
      if (isCi()) {
        return;
      }
      await driver.setOrientation('PORTRAIT');
      await waitForOrientation('PORTRAIT');
      await driver.setOrientation('PORTRAIT');
      await waitForOrientation('PORTRAIT');
    });
  });
});
