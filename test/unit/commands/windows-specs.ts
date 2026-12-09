import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Windows', function () {
  let driver: AndroidUiautomator2Driver;
  let commandStub: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    commandStub = sinon.stub();
    driver.uiautomator2 = {jwproxy: {command: commandStub}} as any;
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('mobile: listWindows', function () {
    it('should pass the filters and the screenshot flag', async function () {
      const windows = [{windowId: 1, displayId: 0, packageName: 'io.appium.android.apis'}];
      commandStub.resolves(windows);
      const filters = {packageName: 'io.appium.*'};
      assert.deepEqual(await driver.execute('mobile: listWindows', {filters, skipScreenshots: true}), windows);
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/list_windows', 'POST', {
        filters,
        skipScreenshots: true,
      });
    });

    it('should send no filters by default', async function () {
      commandStub.resolves([]);
      await driver.execute('mobile: listWindows', {});
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/list_windows', 'POST', {
        filters: undefined,
        skipScreenshots: undefined,
      });
    });
  });

  describe('mobile: listDisplays', function () {
    it('should return the displays from the server', async function () {
      const displays = [{id: 0, name: 'Built-in Screen', isDefault: true}];
      commandStub.resolves(displays);
      assert.deepEqual(await driver.execute('mobile: listDisplays', {}), displays);
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/list_displays', 'POST', {});
    });
  });
});
