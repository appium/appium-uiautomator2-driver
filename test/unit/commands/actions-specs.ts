import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import {errors} from 'appium/driver.js';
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
    for (const enabled of [undefined, false, true]) {
      it(`maps pointer types with useNativePointerTypes=${enabled}`, async function () {
        if (enabled !== undefined) {
          driver.opts.useNativePointerTypes = enabled;
        }
        const key = {type: 'key', id: 'k', actions: []};
        const wheel = {type: 'wheel', id: 'w', actions: []};
        const pointers = [
          {type: 'pointer', id: 'default', actions: []},
          {type: 'pointer', id: 'empty', parameters: {}, actions: []},
          ...['touch', 'mouse', 'pen'].map((id) => ({type: 'pointer', id, parameters: {pointerType: id}, actions: []})),
        ];
        const original = structuredClone(pointers);
        await driver.performActions([key, wheel, ...pointers]);
        const types = enabled ? ['touch', 'touch', 'touch', 'mouse', 'pen'] : Array(5).fill('touch');
        const expected = pointers.map(({type, id, actions}, i) => ({
          type,
          id,
          parameters: {pointerType: types[i]},
          actions,
        }));
        assert.deepEqual(command.firstCall.args, ['/actions', 'POST', {actions: [key, wheel, ...expected]}]);
        assert.deepEqual(pointers, original);
      });
    }

    it('rejects invalid pointer parameters only when native types are enabled', async function () {
      const invalid = [null, [], 'pen', new Date(0), {pointerType: 0}, {pointerType: null}, {pointerType: 'stylus'}];
      const pointers = invalid.map((parameters, i) => ({type: 'pointer', id: String(i), parameters, actions: []}));
      await driver.performActions(pointers);
      const expected = pointers.map((source) => ({...source, parameters: {pointerType: 'touch'}}));
      assert.deepEqual(command.firstCall.args, ['/actions', 'POST', {actions: expected}]);
      driver.opts.useNativePointerTypes = true;
      for (const pointer of pointers) {
        await assert.rejects(driver.performActions([pointer]), errors.InvalidArgumentError);
      }
      sinon.assert.calledOnce(command);
    });

    it('defaults only the missing type without changing extension parameters', async function () {
      driver.opts.useNativePointerTypes = true;
      const pointer = {type: 'pointer', id: 'p', parameters: {extra: true}, actions: []};
      await driver.performActions([pointer]);
      assert.deepEqual(pointer.parameters, {extra: true});
      assert.deepEqual(command.firstCall.args[2].actions, [
        {...pointer, parameters: {extra: true, pointerType: 'touch'}},
      ]);
    });

    it('preserves an explicit pen and its properties across requests', async function () {
      driver.opts.useNativePointerTypes = true;
      const pen = {type: 'pointer', id: 'stylus', parameters: {pointerType: 'pen', extra: true}};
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
