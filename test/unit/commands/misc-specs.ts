import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Misc commands', function () {
  let driver: AndroidUiautomator2Driver;
  let command: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    command = sinon.stub().resolves(undefined);
    driver.uiautomator2 = {jwproxy: {command}} as any;
  });

  afterEach(function () {
    sinon.restore();
  });

  it('should return the page source as a string', async function () {
    command.resolves('<hierarchy/>');
    assert.equal(await driver.getPageSource(), '<hierarchy/>');
    sinon.assert.calledOnceWithExactly(command, '/source', 'GET', {});
  });

  it('should upper-case the requested orientation', async function () {
    await driver.setOrientation('landscape' as any);
    sinon.assert.calledOnceWithExactly(command, '/orientation', 'POST', {orientation: 'LANDSCAPE'});
  });

  it('should send all the rotation axes', async function () {
    await driver.setRotation(0, 90, 180);
    sinon.assert.calledOnceWithExactly(command, '/rotation', 'POST', {x: 0, y: 90, z: 180});
  });

  describe('suspendChromedriverProxy', function () {
    it('should restore the UIA2 proxy and drop chromedriver', async function () {
      const proxyReqRes = sinon.stub();
      const proxyCommand = sinon.stub();
      driver.uiautomator2 = {proxyReqRes, proxyCommand} as any;
      driver.chromedriver = {} as any;
      driver.jwpProxyActive = false;
      driver.suspendChromedriverProxy();
      assert.equal(driver.chromedriver, undefined);
      assert.equal(driver.jwpProxyActive, true);
      await driver.proxyCommand!('/x', 'GET');
      sinon.assert.calledOnce(proxyCommand);
    });

    it('should do nothing if the UIA2 proxy is not available', function () {
      driver.uiautomator2 = {} as any;
      driver.chromedriver = {} as any;
      driver.suspendChromedriverProxy();
      assert.ok(driver.chromedriver);
    });
  });

  describe('mobileShake', function () {
    let shake: sinon.SinonStub;

    beforeEach(function () {
      shake = sinon.stub().resolves();
      driver.adb = {shake} as any;
      sinon.stub(driver, 'isEmulator').returns(true);
    });

    it('should refuse to shake a real device', async function () {
      (driver.isEmulator as sinon.SinonStub).returns(false);
      await assert.rejects(driver.mobileShake(), /only available for emulators/);
      sinon.assert.notCalled(shake);
    });

    it('should use the default duration if none is given', async function () {
      await driver.mobileShake();
      sinon.assert.calledOnceWithExactly(shake, {});
    });

    it('should pass on a valid duration, including the bounds', async function () {
      for (const durationMs of [500, 3000, 60000]) {
        await driver.mobileShake(durationMs);
        assert.deepEqual(shake.lastCall.args[0], {durationMs});
      }
    });

    for (const bad of [499, 60001, 1.5, '1000' as any]) {
      it(`should reject the duration ${JSON.stringify(bad)}`, async function () {
        await assert.rejects(driver.mobileShake(bad), /'durationMs' must be an integer from 500 to 60000/);
        sinon.assert.notCalled(shake);
      });
    }
  });
});
