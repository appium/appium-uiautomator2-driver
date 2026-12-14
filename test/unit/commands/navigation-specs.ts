import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Navigation', function () {
  let driver: AndroidUiautomator2Driver;
  let startUri: sinon.SinonStub;
  let keyevent: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    startUri = sinon.stub().resolves();
    keyevent = sinon.stub().resolves();
    driver.adb = {startUri, keyevent} as any;
  });

  afterEach(function () {
    sinon.restore();
  });

  it('should open the url in the app under test', async function () {
    driver.opts.appPackage = 'com.example';
    await driver.setUrl('https://example.com');
    sinon.assert.calledOnceWithExactly(startUri, 'https://example.com', 'com.example');
  });

  describe('mobileDeepLink', function () {
    it('should wait for the launch by default', async function () {
      await driver.mobileDeepLink('app://x', 'com.example');
      sinon.assert.calledOnceWithExactly(startUri, 'app://x', 'com.example', {waitForLaunch: true});
    });

    it('should let Android pick the app if no package is given', async function () {
      await driver.mobileDeepLink('app://x');
      sinon.assert.calledOnceWithExactly(startUri, 'app://x', undefined, {waitForLaunch: true});
    });

    it('should pass on waitForLaunch', async function () {
      await driver.mobileDeepLink('app://x', 'com.example', false);
      assert.deepEqual(startUri.firstCall.args[2], {waitForLaunch: false});
    });
  });

  it('should go back by sending the back key', async function () {
    await driver.back();
    sinon.assert.calledOnceWithExactly(keyevent, 4);
  });
});
