import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Actions commands', function () {
  let driver: AndroidUiautomator2Driver;
  let command: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    command = sinon.stub().resolves(undefined);
    driver.uiautomator2 = {jwproxy: {command}} as any;
    sinon.stub(driver.log, 'debug');
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('performActions', function () {
    it('keeps omitted, empty, touch and mouse pointer types touch-based', async function () {
      const key = {type: 'key', id: 'k', actions: []};
      const pointers = [
        {type: 'pointer', id: 'default', actions: []},
        {type: 'pointer', id: 'empty', parameters: {}, actions: []},
        {type: 'pointer', id: 'finger', parameters: {pointerType: 'touch'}, actions: []},
        {type: 'pointer', id: 'mouse', parameters: {pointerType: 'mouse'}, actions: []},
      ];
      await driver.performActions([key, ...pointers]);
      const touch = pointers.map(({type, id, actions}) => ({type, id, parameters: {pointerType: 'touch'}, actions}));
      assert.deepEqual(command.firstCall.args, ['/actions', 'POST', {actions: [key, ...touch]}]);
    });

    it('preserves an explicit pen and its properties across requests', async function () {
      const pen = {type: 'pointer', id: 'stylus', parameters: {pointerType: 'pen'}};
      const press = {
        ...pen,
        actions: [
          {type: 'pointerMove', x: 20, y: 30, duration: 0},
          {type: 'pointerDown', button: 0, pressure: 0.5, tiltX: 20},
        ],
      };
      const release = {...pen, actions: [{type: 'pointerUp', button: 0}]};
      const original = structuredClone([press, release]);
      await driver.performActions([press]);
      await driver.performActions([release]);
      assert.deepEqual([press, release], original);
      assert.deepEqual(
        command.args,
        original.map((source) => ['/actions', 'POST', {actions: [source]}]),
      );
    });

    it('should not modify the actions of the caller', async function () {
      const pointerAction = {type: 'pointer', id: 'p', parameters: {pointerType: 'mouse'}, actions: []};
      await driver.performActions([pointerAction]);
      assert.equal(pointerAction.parameters.pointerType, 'mouse');
    });
  });

  it('should release touches on the session server', async function () {
    driver.uiautomator2 = {jwproxy: {command}, supportsTouchRelease: true} as any;
    await driver.releaseActions();
    sinon.assert.calledOnceWithExactly(command, '/actions', 'DELETE');
  });

  it('should propagate touch release failures', async function () {
    driver.uiautomator2 = {jwproxy: {command}, supportsTouchRelease: true} as any;
    command.rejects(new Error('Could not lift pointer'));
    await assert.rejects(driver.releaseActions(), /Could not lift pointer/);
  });

  it('should skip release on legacy servers', async function () {
    await driver.releaseActions();
    sinon.assert.notCalled(command);
  });

  describe('scheduled actions', function () {
    it('should send all the schedule options', async function () {
      const steps = [{type: 'pointer'}];
      await driver.mobileScheduleAction('a', steps, 1, 2, 3, 4, 5);
      sinon.assert.calledOnceWithExactly(command, '/appium/schedule_action', 'POST', {
        name: 'a',
        steps,
        maxPass: 1,
        maxFail: 2,
        times: 3,
        intervalMs: 4,
        maxHistoryItems: 5,
      });
    });

    it('should read the history and unschedule by name', async function () {
      await driver.mobileGetActionHistory('a');
      await driver.mobileUnscheduleAction('a');
      assert.deepEqual(command.firstCall.args, ['/appium/action_history', 'POST', {name: 'a'}]);
      assert.deepEqual(command.secondCall.args, ['/appium/unschedule_action', 'POST', {name: 'a'}]);
    });
  });
});
