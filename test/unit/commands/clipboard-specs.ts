import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Clipboard', function () {
  let driver: AndroidUiautomator2Driver;
  let commandStub: sinon.SinonStub;
  let settingsGetClipboardStub: sinon.SinonStub;
  let getApiLevelStub: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    commandStub = sinon.stub().resolves('ZnJvbSBzZXJ2ZXI=');
    driver.uiautomator2 = {jwproxy: {command: commandStub}} as any;
    settingsGetClipboardStub = sinon.stub().resolves('ZnJvbSBzZXR0aW5ncw==');
    sinon.stub(driver, 'settingsApp').get(() => ({getClipboard: settingsGetClipboardStub}) as any);
    getApiLevelStub = sinon.stub();
    driver.adb = {getApiLevel: getApiLevelStub} as any;
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('mobile: getClipboard', function () {
    it('should read the clipboard from the server below API 29', async function () {
      getApiLevelStub.resolves(28);
      assert.equal(await driver.execute('mobile: getClipboard', {}), 'ZnJvbSBzZXJ2ZXI=');
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/device/get_clipboard', 'POST', {});
      sinon.assert.notCalled(settingsGetClipboardStub);
    });

    it('should read the clipboard from the settings app on API 29 and above', async function () {
      getApiLevelStub.resolves(29);
      assert.equal(await driver.execute('mobile: getClipboard', {}), 'ZnJvbSBzZXR0aW5ncw==');
      sinon.assert.calledOnce(settingsGetClipboardStub);
      sinon.assert.notCalled(commandStub);
    });

    it('should convert a non-string clipboard value to a string', async function () {
      getApiLevelStub.resolves(28);
      commandStub.resolves(123);
      assert.equal(await driver.execute('mobile: getClipboard', {}), '123');
    });
  });

  describe('mobile: setClipboard', function () {
    it('should default the content type to plaintext', async function () {
      await driver.execute('mobile: setClipboard', {content: 'aGVsbG8='});
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/device/set_clipboard', 'POST', {
        content: 'aGVsbG8=',
        contentType: 'plaintext',
        label: undefined,
      });
    });

    it('should pass the label', async function () {
      await driver.execute('mobile: setClipboard', {content: 'aGVsbG8=', contentType: 'plaintext', label: 'greeting'});
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/device/set_clipboard', 'POST', {
        content: 'aGVsbG8=',
        contentType: 'plaintext',
        label: 'greeting',
      });
    });

    it('should require the content', async function () {
      await assert.rejects(driver.execute('mobile: setClipboard', {}), /content/);
      sinon.assert.notCalled(commandStub);
    });
  });
});
