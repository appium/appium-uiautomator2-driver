import assert from 'node:assert/strict';
import {describe, it, before, after} from 'node:test';

import type {Browser} from 'webdriverio';

import {APIDEMOS_CAPS} from '../../desired.js';
import {initSession, deleteSession} from '../../helpers/session.js';

const atv = 'android.widget.TextView';
const f = 'android.widget.FrameLayout';

describe('Find - xpath', function () {
  let driver: Browser;
  before(async function () {
    driver = await initSession(APIDEMOS_CAPS);
  });
  after(async function () {
    await deleteSession();
  });

  it('should find elements by type and text', async function () {
    const el = await driver.$(`//${atv}`);
    assert.strictEqual((await el.getText()).toLowerCase(), 'api demos');
    assert.strictEqual(await driver.$(`//${atv}[@text='Accessibility']`).getText(), 'Accessibility');
  });
  it('should find element by attribute', async function () {
    const els = await driver.$$(`//*[@enabled='true' and @resource-id='android:id/list']`);
    assert.strictEqual(await els.length, 1);
  });
  it('should find element by index and embedded desc', async function () {
    const el = await driver.$(`//${f}//${atv}[5]`);
    assert.strictEqual(await el.getText(), 'Content');
  });
  it('should find the last element', async function () {
    const el = await driver.$(`(//${atv})[last()]`);
    const text = await el.getText();
    assert.ok(['OS', 'Text', 'Views', 'Preference'].includes(text));
  });
  it('should find all elements', async function () {
    const els = await driver.$$(`//*`);
    assert.ok((await els.length) > 2);
  });
  it('should find less elements with compression turned on', async function () {
    await driver.updateSettings({ignoreUnimportantViews: false});
    const elementsWithoutCompression = await driver.$$(`//*`);
    await driver.updateSettings({ignoreUnimportantViews: true});
    const elementsWithCompression = await driver.$$(`//*`);
    assert.ok((await elementsWithoutCompression.length) > (await elementsWithCompression.length));
  });
});
