import assert from 'node:assert/strict';
import {describe, it, before, after} from 'node:test';

import type {Browser} from 'webdriverio';

import {APIDEMOS_CAPS} from '../../desired.js';
import {initSession, deleteSession} from '../../helpers/session.js';

describe('apidemo - attributes', function () {
  let driver: Browser;
  let animationEl: Awaited<ReturnType<Browser['$']>>;

  before(async function () {
    driver = await initSession(APIDEMOS_CAPS);
    animationEl = await driver.$('~Animation');
    await animationEl.waitForDisplayed({timeout: 5000});
  });
  after(async function () {
    await deleteSession();
  });
  it('should read the element attributes', async function () {
    assert.strictEqual(await animationEl.getAttribute('resourceId'), 'android:id/text1');
    assert.strictEqual(await animationEl.getAttribute('text'), 'Animation');
    assert.strictEqual(await animationEl.getAttribute('name'), 'Animation');
    assert.strictEqual(await animationEl.getAttribute('contentDescription'), 'Animation');
    assert.strictEqual(await animationEl.getAttribute('displayed'), 'true');
    assert.strictEqual(await animationEl.getAttribute('enabled'), 'true');
    assert.strictEqual(await animationEl.isDisplayed(), true);
  });
  it('should get the element location and size', async function () {
    const location = await animationEl.getLocation();
    assert.ok(location.x >= 0);
    assert.ok(location.y >= 0);
    const size = await animationEl.getSize();
    assert.ok(size.width >= 0);
    assert.ok(size.height >= 0);
  });
});
