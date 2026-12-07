import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import type {SendKeysOpts} from 'appium-android-driver';
import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Keyboard', function () {
  let driver: AndroidUiautomator2Driver;
  let commandStub: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    commandStub = sinon.stub().resolves(null);
    driver.uiautomator2 = {jwproxy: {command: commandStub}} as any;
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('pressKeyCode', function () {
    it('should proxy the key code and metastate', async function () {
      await driver.pressKeyCode(4, 1);
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/device/press_keycode', 'POST', {
        keycode: 4,
        metastate: 1,
        flags: undefined,
      });
    });
  });

  describe('longPressKeyCode', function () {
    it('should proxy to the long press endpoint', async function () {
      await driver.longPressKeyCode(4, 1);
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/device/long_press_keycode', 'POST', {
        keycode: 4,
        metastate: 1,
        flags: undefined,
      });
    });
  });

  describe('mobile: pressKey', function () {
    it('should press the key by default', async function () {
      await driver.execute('mobile: pressKey', {keycode: 66});
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/device/press_keycode', 'POST', {
        keycode: 66,
        metastate: undefined,
        flags: undefined,
        source: undefined,
      });
    });

    it('should long press the key and pass all options', async function () {
      await driver.execute('mobile: pressKey', {
        keycode: 66,
        metastate: 1,
        flags: '2',
        isLongPress: true,
        source: 257,
      });
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/device/long_press_keycode', 'POST', {
        keycode: 66,
        metastate: 1,
        flags: '2',
        source: 257,
      });
    });

    it('should require the keycode', async function () {
      await assert.rejects(driver.execute('mobile: pressKey', {}), /keycode/);
      sinon.assert.notCalled(commandStub);
    });
  });

  describe('mobile: type', function () {
    let typeUnicodeStub: sinon.SinonStub;

    beforeEach(function () {
      typeUnicodeStub = sinon.stub().resolves(true);
      sinon.stub(driver, 'settingsApp').get(() => ({typeUnicode: typeUnicodeStub}) as any);
    });

    it('should type the text through the settings app', async function () {
      assert.equal(await driver.execute('mobile: type', {text: 'héllo'}), true);
      sinon.assert.calledOnceWithExactly(typeUnicodeStub, 'héllo');
      sinon.assert.notCalled(commandStub);
    });

    it('should convert numbers and booleans to strings', async function () {
      await driver.execute('mobile: type', {text: 42});
      await driver.execute('mobile: type', {text: false});
      assert.deepEqual(typeUnicodeStub.args, [['42'], ['false']]);
    });

    it('should require the text', async function () {
      await assert.rejects(driver.execute('mobile: type', {}), /text/);
      sinon.assert.notCalled(typeUnicodeStub);
    });
  });

  describe('doSendKeys', function () {
    it('should proxy the params to the keys endpoint', async function () {
      const params: SendKeysOpts = {text: 'abc', replace: true};
      await driver.doSendKeys(params);
      sinon.assert.calledOnceWithExactly(commandStub, '/keys', 'POST', params);
    });
  });

  describe('keyevent', function () {
    it('should send the key code through adb and ignore the metastate', async function () {
      const keyeventStub = sinon.stub().resolves();
      driver.adb = {keyevent: keyeventStub} as any;
      await driver.keyevent(3, 1);
      sinon.assert.calledOnceWithExactly(keyeventStub, 3);
    });
  });
});
