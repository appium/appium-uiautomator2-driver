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
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('performActions', function () {
    it('passes the action sources to a server with pointer policy support unchanged', async function () {
      driver.uiautomator2 = {jwproxy: {command}, supportsActionsPointerPolicy: true} as any;
      const actions = [
        {type: 'pointer', id: 'mouse', parameters: {pointerType: 'mouse'}, actions: []},
        {type: 'pointer', id: 'pen', parameters: {pointerType: 'pen'}, actions: []},
        {type: 'pointer', id: 'default', actions: []},
        {type: 'pointer', id: 'invalid', parameters: null, actions: []},
        null,
      ];
      await driver.performActions(actions as never);
      sinon.assert.calledOnceWithExactly(command, '/actions', 'POST', {actions});
      assert.equal(command.firstCall.args[2].actions, actions);
    });

    it('passes a null actions value through to a server with pointer policy support', async function () {
      driver.uiautomator2 = {jwproxy: {command}, supportsActionsPointerPolicy: true} as any;
      await driver.performActions(null as never);
      sinon.assert.calledOnceWithExactly(command, '/actions', 'POST', {actions: null});
    });

    it('passes null values through the legacy fallback', async function () {
      await driver.performActions(null as never);
      const pointer = {type: 'pointer', id: 'p', actions: []};
      await driver.performActions([null, pointer] as never);
      assert.deepEqual(command.firstCall.args, ['/actions', 'POST', {actions: null}]);
      assert.deepEqual(command.secondCall.args, [
        '/actions',
        'POST',
        {actions: [null, {...pointer, parameters: {pointerType: 'touch'}}]},
      ]);
    });

    it('maps all valid pointer types and omitted defaults to touch on legacy servers', async function () {
      const pointer = {type: 'pointer', id: 'p', actions: []};
      for (const extra of [
        {},
        {parameters: {}},
        ...['mouse', 'pen', 'touch'].map((pointerType) => ({parameters: {pointerType}})),
      ]) {
        await driver.performActions([{...pointer, ...extra}]);
        assert.deepEqual(command.lastCall.args[2].actions, [{...pointer, parameters: {pointerType: 'touch'}}]);
      }
    });

    it('forwards an empty list', async function () {
      await driver.performActions([]);
      sinon.assert.calledOnceWithExactly(command, '/actions', 'POST', {actions: []});
    });

    it('should force the touch pointer type on pointer actions only', async function () {
      const keyAction = {type: 'key', id: 'k', actions: []};
      const pointerAction = {type: 'pointer', id: 'p', parameters: {pointerType: 'mouse'}, actions: []};
      await driver.performActions([keyAction, pointerAction]);
      const [endpoint, method, payload] = command.firstCall.args;
      assert.equal(endpoint, '/actions');
      assert.equal(method, 'POST');
      assert.deepEqual(payload.actions, [keyAction, {...pointerAction, parameters: {pointerType: 'touch'}}]);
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
