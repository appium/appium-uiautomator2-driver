import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Element commands', function () {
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

  describe('boolean attributes', function () {
    const cases: Array<[string, () => Promise<boolean>]> = [
      ['displayed', () => driver.elementDisplayed('e1')],
      ['enabled', () => driver.elementEnabled('e1')],
      ['selected', () => driver.elementSelected('e1')],
    ];
    for (const [attr, call] of cases) {
      it(`should read ${attr} from the attribute endpoint`, async function () {
        command.resolves('true');
        assert.equal(await call(), true);
        sinon.assert.calledOnceWithExactly(command, `/element/e1/attribute/${attr}`, 'GET', {});
      });
    }

    it('should accept any case of true and treat anything else as false', async function () {
      command.resolves('TRUE');
      assert.equal(await driver.elementDisplayed('e1'), true);
      for (const value of ['false', 'null', '']) {
        command.resolves(value);
        assert.equal(await driver.elementDisplayed('e1'), false, value);
      }
    });
  });

  it('should return the attribute as a string', async function () {
    command.resolves(12);
    assert.strictEqual(await driver.getAttribute('contentSize', 'e1'), '12');
  });

  it('should return null for an attribute which has no value', async function () {
    command.resolves(null);
    assert.strictEqual(await driver.getAttribute('hint', 'e1'), null);
  });

  describe('setValueImmediate', function () {
    it('should join the keys and not replace the current value', async function () {
      await driver.setValueImmediate(['a', 'b', 'c'], 'e1');
      sinon.assert.calledOnceWithExactly(command, '/element/e1/value', 'POST', {
        elementId: 'e1',
        text: 'abc',
        replace: false,
      });
    });

    it('should pass a string as is', async function () {
      await driver.setValueImmediate('abc', 'e1');
      assert.equal(command.firstCall.args[2].text, 'abc');
    });
  });

  it('should ask the server to replace the value', async function () {
    await driver.mobileReplaceElementValue('e1', 'new');
    sinon.assert.calledOnceWithExactly(command, '/element/e1/value', 'POST', {text: 'new', replace: true});
  });

  it('should send the element id in the click and clear payloads', async function () {
    await driver.click('e1');
    await driver.clear('e2');
    assert.deepEqual(command.firstCall.args, ['/element/e1/click', 'POST', {element: 'e1'}]);
    assert.deepEqual(command.secondCall.args, ['/element/e2/clear', 'POST', {elementId: 'e2'}]);
  });

  describe('getElementRect', function () {
    it('should use the native proxy in the native context', async function () {
      sinon.stub(driver, 'isWebContext').returns(false);
      command.resolves({x: 1, y: 2, width: 3, height: 4});
      assert.deepEqual(await driver.getElementRect('e1'), {x: 1, y: 2, width: 3, height: 4});
      sinon.assert.calledOnceWithExactly(command, '/element/e1/rect', 'GET');
    });

    it('should use chromedriver in a web context', async function () {
      sinon.stub(driver, 'isWebContext').returns(true);
      const chromeCommand = sinon.stub().resolves({x: 5, y: 6, width: 7, height: 8});
      driver.chromedriver = {jwproxy: {command: chromeCommand}} as any;
      assert.deepEqual(await driver.getElementRect('e1'), {x: 5, y: 6, width: 7, height: 8});
      sinon.assert.notCalled(command);
      sinon.assert.calledOnceWithExactly(chromeCommand, '/element/e1/rect', 'GET');
    });
  });

  it('should forward the set value options to the server', async function () {
    const params = {elementId: 'e1', text: 'a', replace: true} as any;
    await driver.doSetElementValue(params);
    sinon.assert.calledOnceWithExactly(command, '/element/e1/value', 'POST', params);
  });
});
