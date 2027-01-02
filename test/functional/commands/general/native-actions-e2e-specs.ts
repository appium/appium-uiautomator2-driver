import assert from 'node:assert/strict';
import {after, before, beforeEach, describe, it} from 'node:test';

import type {Browser} from 'webdriverio';

import {amendCapabilities, APIDEMOS_CAPS, APIDEMOS_PACKAGE} from '../../desired.js';
import {deleteSession, initSession} from '../../helpers/session.js';

interface Report {
  revision: number;
  clicks: number;
  activePointers: number;
  events: {
    action: string;
    source: number;
    actionIndex: number;
    buttonState: number;
    downTime: number;
    eventTime: number;
    pointers: {id: number; toolType: number; pressure: number; x: number; y: number}[];
  }[];
}

describe('native W3C pointer state', function () {
  let driver: Browser;
  const element = (name: string) => driver.$(`id=${APIDEMOS_PACKAGE}:id/${name}`);

  function useSession(native = false) {
    before(async function () {
      driver = await initSession(
        amendCapabilities(APIDEMOS_CAPS, {
          'appium:appActivity': '.view.InputEvents',
          ...(native && {'appium:useNativePointerTypes': true}),
          ...(process.env.ANDROID_SERIAL && {'appium:udid': process.env.ANDROID_SERIAL}),
          'appium:skipServerInstallation': process.env.APPIUM_SKIP_SERVER_INSTALLATION === 'true',
        }),
      );
    });
    after(deleteSession);
    beforeEach(async function () {
      await driver.releaseActions();
      const report = await updateReport('input_reset');
      assert.equal(report.events.length, 0);
    });
  }

  async function snapshot(): Promise<Report> {
    return JSON.parse(await element('event_history').getText()) as Report;
  }

  async function updateReport(button: 'input_reset' | 'input_read'): Promise<Report> {
    const {revision} = await snapshot();
    await element(button).click();
    // Android may run the posted click callback after the click command returns.
    return await driver.waitUntil(async () => {
      const report = await snapshot();
      return report.revision > revision && report;
    });
  }

  async function point(name: string) {
    const rect = await driver.getElementRect((await element(name)).elementId);
    return {
      type: 'pointerMove',
      duration: 0,
      origin: 'viewport',
      x: Math.floor(rect.x + rect.width / 2),
      y: Math.floor(rect.y + rect.height / 2),
    } as const;
  }

  const down = {type: 'pointerDown', button: 0} as const;
  const up = {type: 'pointerUp', button: 0} as const;
  const mouse = {type: 'pointer', parameters: {pointerType: 'mouse'}} as const;
  const touch = {type: 'pointer', parameters: {pointerType: 'touch'}} as const;

  async function restartRecorder() {
    await driver.execute('mobile: startActivity', {
      component: `${APIDEMOS_PACKAGE}/.view.InputEvents`,
      flags: '0x10008000', // NEW_TASK | CLEAR_TASK
      wait: true,
      stop: false,
    });
    // The previous Activity has already published a reset in beforeEach.
    await driver.waitUntil(async () => (await snapshot()).revision === 1);
  }

  async function pressTwoFingers() {
    await driver.performActions([
      {...touch, id: 'first', actions: [await point('input_check'), down]},
      {...touch, id: 'second', actions: [await point('input_pad'), down]},
    ]);
  }

  async function assertNativeTap(
    {x, y}: {x: number; y: number},
    type: 'touch' | 'mouse' | 'pen' = 'touch',
    downMask = 0,
  ) {
    const {events, clicks, activePointers} = await updateReport('input_read');
    assert.deepEqual(
      events.map((e) => e.action),
      ['ACTION_DOWN', 'ACTION_UP'],
    );
    const [source, tool] = {
      touch: [0x1002, 1],
      mouse: [0x2002, 3],
      pen: [0x4002, 2],
    }[type];
    for (const event of events) {
      assert.equal(event.source, source);
      const [pointer] = event.pointers;
      assert.equal(pointer.toolType, tool);
      assert.equal(pointer.id, events[0].pointers[0].id);
      assert.equal(pointer.x, x);
      assert.equal(pointer.y, y);
    }
    if (type === 'pen') {
      assert.equal(events[0].pointers[0].pressure, 0.5);
    }
    assert.deepEqual(
      events.map((event) => event.buttonState),
      [downMask, 0],
    );
    assert.equal(activePointers, 0);
    assert.equal(events[0].downTime, events[1].downTime);
    assert.equal(clicks, 1);
    assert.equal(await element('input_check').getAttribute('checked'), 'true');
  }

  describe('default pointer conversion', function () {
    useSession();

    it('converts explicit pen input to touch', async function () {
      const move = await point('input_check');
      await driver.performActions([
        {type: 'pointer', id: 'pen', parameters: {pointerType: 'pen'}, actions: [move, down, up]},
      ]);
      await assertNativeTap(move);
    });

    it('delivers consecutive taps with and without a pause', async function () {
      const move = await point('input_check');
      const pause = {type: 'pause', duration: 100} as const;
      await driver.performActions([{...touch, id: 'repeat', actions: [move, down, up, down, up, pause, down, up]}]);

      const {events, clicks, activePointers} = await updateReport('input_read');
      assert.equal(clicks, 3);
      assert.equal(activePointers, 0);
      assert.equal(events.length, 6);
      for (let i = 0; i < events.length; i += 2) {
        const press = events[i];
        const lift = events[i + 1];
        assert.equal(press.action, 'ACTION_DOWN');
        assert.equal(lift.action, 'ACTION_UP');
        assert.equal(press.downTime, lift.downTime);
      }
      const elapsed = events[4].eventTime - events[3].eventTime;
      assert.ok(elapsed >= pause.duration, `Third tap followed the release after ${elapsed}ms`);
    });

    it('keeps the source ID when converting mouse input to native touch', async function () {
      const move = await point('input_check');
      await driver.performActions([{...mouse, id: 'held', actions: [move, down]}]);
      await driver.performActions([{...mouse, id: 'other', actions: [move, up]}]);
      assert.equal(await element('input_check').getAttribute('checked'), 'false');
      await driver.performActions([{...mouse, id: 'held', actions: [up]}]);
      await assertNativeTap(move);
    });

    it('keeps the converted mouse position but drops the press after window loss', async function () {
      const move = await point('input_check');
      await driver.performActions([{...mouse, id: 'held', actions: [move, down]}]);
      await restartRecorder();
      await driver.performActions([{...mouse, id: 'held', actions: [down, up]}]);
      await assertNativeTap(move);
    });

    it('releases lost fingers twice without clicking the replacement window', async function () {
      await pressTwoFingers();
      await restartRecorder();
      await driver.releaseActions();
      await driver.releaseActions();
      const report = await updateReport('input_read');
      assert.deepEqual(report.events, []);
      assert.equal(report.activePointers, 0);
      assert.equal(report.clicks, 0);
      assert.equal(await element('input_check').getAttribute('checked'), 'false');
      const move = await point('input_check');
      await driver.performActions([{...touch, id: 'first', actions: [move, down, up]}]);
      await assertNativeTap(move);
    });

    it('releases two fingers in reverse order exactly once', async function () {
      await pressTwoFingers();
      await driver.releaseActions();
      await driver.releaseActions();
      const {events, clicks, activePointers} = await updateReport('input_read');
      assert.deepEqual(
        events.map((e) => e.action),
        ['ACTION_DOWN', 'ACTION_POINTER_DOWN', 'ACTION_POINTER_UP', 'ACTION_UP'],
      );
      assert.equal(events[2].actionIndex, 1);
      assert.equal(events[3].pointers[0].id, events[0].pointers[0].id);
      assert.ok(events.every((e) => e.downTime === events[0].downTime));
      assert.equal(activePointers, 0);
      assert.equal(clicks, 2);
      assert.equal(await element('input_check').getAttribute('checked'), 'true');
    });
  });

  describe('with useNativePointerTypes', function () {
    useSession(true);
    const pen = {type: 'pointer', id: 'stylus', parameters: {pointerType: 'pen'}} as const;

    it('keeps an omitted pointer type touch-based', async function () {
      const move = await point('input_check');
      await driver.performActions([{type: 'pointer', id: 'default', actions: [move, down, up]}]);
      await assertNativeTap(move);
    });

    it('delivers an explicit mouse as a mouse', async function () {
      const move = await point('input_check');
      await driver.performActions([{...mouse, id: 'mouse', actions: [move, down, up]}]);
      await assertNativeTap(move, 'mouse', 1);
    });

    it('releases a held pen tip exactly once', async function () {
      const move = await point('input_check');
      await driver.performActions([{...pen, actions: [move, {...down, pressure: 0.5}]}]);
      await driver.releaseActions();
      await driver.releaseActions();
      await assertNativeTap(move, 'pen');
    });

    for (const [name, button, mask] of [
      ['tip', 0, 0],
      ['barrel button', 2, 0x20],
    ] as const) {
      it(`delivers the pen ${name} across commands`, async function () {
        const move = await point('input_check');
        await driver.performActions([{...pen, actions: [move, {...down, button, pressure: 0.5}]}]);
        await driver.performActions([{...pen, actions: [{...up, button}]}]);
        await assertNativeTap(move, 'pen', mask);
      });
    }
  });
});
