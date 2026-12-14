import assert from 'node:assert/strict';
import {describe, it, before, after} from 'node:test';

import type {Browser} from 'webdriverio';

import {APIDEMOS_CAPS} from '../../desired.js';
import {initSession, deleteSession} from '../../helpers/session.js';

describe('Find - CSS', function () {
  let driver: Browser;
  before(async function () {
    driver = await initSession(APIDEMOS_CAPS);
  });
  after(async function () {
    await deleteSession();
  });

  it('should find an element by id (android resource-id)', async function () {
    assert.ok(await driver.$('#android\\:id\\/text1').elementId);
    assert.ok(await driver.$('*[id="android:id/text1"]').elementId);
    assert.ok(await driver.$('*[resource-id="android:id/text1"]').elementId);
  });
  it('should find elements using the attribute operators', async function () {
    for (const op of ['^=', '$=', '~=', '*=']) {
      assert.ok(await driver.$(`*[description${op}"Animation"]`).elementId, `operator ${op}`);
    }
  });
  it('should find all the descendants matching nested selectors', async function () {
    // A descendant combinator selects every match below the focused list, not just the first one
    const els = await driver.$$('*[focused=true] *[clickable=true]');
    assert.ok((await els.length) > 1);
  });
  it('should find an element by a unicode text', async function () {
    await driver.startActivity({appPackage: 'io.appium.android.apis', appActivity: '.text.Unicode'});
    const el = await driver.$('*[text="عربي"]:instance(0)');
    assert.strictEqual(await el.getText(), 'عربي');
  });
});
