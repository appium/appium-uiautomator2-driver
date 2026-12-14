import assert from 'node:assert/strict';
import {describe, it, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Battery', function () {
  afterEach(function () {
    sinon.restore();
  });

  it('should report the server status as the state, like on iOS', async function () {
    const driver = new AndroidUiautomator2Driver();
    const command = sinon.stub().resolves({level: 0.85, status: 2});
    driver.uiautomator2 = {jwproxy: {command}} as any;
    assert.deepEqual(await driver.mobileGetBatteryInfo(), {level: 0.85, state: 2});
    sinon.assert.calledOnceWithExactly(command, '/appium/device/battery_info', 'GET', {});
  });
});
