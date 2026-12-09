import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Alert', function () {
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

  describe('getAlertText', function () {
    it('should return the alert text as a string', async function () {
      commandStub.resolves('Allow access?');
      assert.equal(await driver.getAlertText(), 'Allow access?');
      sinon.assert.calledOnceWithExactly(commandStub, '/alert/text', 'GET', {});
    });

    it('should convert a non-string server value to a string', async function () {
      commandStub.resolves(123);
      assert.equal(await driver.getAlertText(), '123');
    });
  });

  describe('mobile: acceptAlert', function () {
    it('should pass the button label', async function () {
      await driver.execute('mobile: acceptAlert', {buttonLabel: 'OK'});
      sinon.assert.calledOnceWithExactly(commandStub, '/alert/accept', 'POST', {buttonLabel: 'OK'});
    });

    it('should let the server detect the button if no label is given', async function () {
      await driver.execute('mobile: acceptAlert', {});
      sinon.assert.calledOnceWithExactly(commandStub, '/alert/accept', 'POST', {buttonLabel: undefined});
    });
  });

  describe('mobile: dismissAlert', function () {
    it('should pass the button label', async function () {
      await driver.execute('mobile: dismissAlert', {buttonLabel: 'OK'});
      sinon.assert.calledOnceWithExactly(commandStub, '/alert/dismiss', 'POST', {buttonLabel: 'OK'});
    });

    it('should let the server detect the button if no label is given', async function () {
      await driver.execute('mobile: dismissAlert', {});
      sinon.assert.calledOnceWithExactly(commandStub, '/alert/dismiss', 'POST', {buttonLabel: undefined});
    });
  });

  describe('postAcceptAlert', function () {
    it('should accept the alert without a button label', async function () {
      await driver.postAcceptAlert();
      sinon.assert.calledOnceWithExactly(commandStub, '/alert/accept', 'POST', {buttonLabel: undefined});
    });
  });

  describe('postDismissAlert', function () {
    it('should dismiss the alert without a button label', async function () {
      await driver.postDismissAlert();
      sinon.assert.calledOnceWithExactly(commandStub, '/alert/dismiss', 'POST', {buttonLabel: undefined});
    });
  });
});
