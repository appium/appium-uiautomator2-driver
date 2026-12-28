import assert from 'node:assert/strict';
import {after, before, beforeEach, describe, it} from 'node:test';

import type {Browser} from 'webdriverio';

import {amendCapabilities, APIDEMOS_CAPS, APIDEMOS_PACKAGE} from '../../desired.js';
import {deleteSession, initSession} from '../../helpers/session.js';

const apk = process.env.APPIUM_INPUT_EVENTS_APK;

interface Report {
  revision: number;
  clicks: number;
  activePointers: number;
  events: {
    action: string;
    source: number;
    actionIndex: number;
    downTime: number;
    pointers: {id: number; toolType: number}[];
  }[];
}

// The pinned ApiDemos release predates the input recorder.
describe(
  'native W3C pointer state',
  {skip: !apk && 'Set APPIUM_INPUT_EVENTS_APK to an ApiDemos build with InputEvents'},
  function () {
    let driver: Browser;
    const element = (name: string) => driver.$(`id=${APIDEMOS_PACKAGE}:id/${name}`);

    before(async function () {
      driver = await initSession(
        amendCapabilities(APIDEMOS_CAPS, {
          'appium:app': apk,
          'appium:appActivity': '.view.InputEvents',
          ...(process.env.ANDROID_SERIAL && {'appium:udid': process.env.ANDROID_SERIAL}),
          'appium:skipServerInstallation': process.env.APPIUM_SKIP_SERVER_INSTALLATION === 'true',
        }),
      );
    });
    after(deleteSession);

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

    beforeEach(async function () {
      await driver.releaseActions();
      const report = await updateReport('input_reset');
      assert.equal(report.events.length, 0);
    });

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

    it('keeps the source ID when converting mouse input to native touch', async function () {
      const move = await point('input_check');
      const mouse = {type: 'pointer', parameters: {pointerType: 'mouse'}} as const;
      await driver.performActions([{...mouse, id: 'held', actions: [move, down]}]);
      await driver.performActions([{...mouse, id: 'other', actions: [move, up]}]);
      assert.equal(await element('input_check').getAttribute('checked'), 'false');
      await driver.performActions([{...mouse, id: 'held', actions: [up]}]);
      const {events, clicks} = await updateReport('input_read');
      assert.deepEqual(
        events.map((e) => e.action),
        ['ACTION_DOWN', 'ACTION_UP'],
      );
      assert.equal(events[0].source, 0x1002); // SOURCE_TOUCHSCREEN
      assert.equal(events[0].pointers[0].toolType, 1); // TOOL_TYPE_FINGER
      assert.equal(events[0].downTime, events[1].downTime);
      assert.equal(clicks, 1);
      assert.equal(await element('input_check').getAttribute('checked'), 'true');
    });

    it('releases two fingers in reverse order exactly once', async function () {
      const touch = {type: 'pointer', parameters: {pointerType: 'touch'}} as const;
      await driver.performActions([
        {...touch, id: 'first', actions: [await point('input_check'), down]},
        {...touch, id: 'second', actions: [await point('input_pad'), down]},
      ]);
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
  },
);
