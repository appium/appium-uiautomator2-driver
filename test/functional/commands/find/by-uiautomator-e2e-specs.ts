import assert from 'node:assert/strict';
import {describe, it, before, after} from 'node:test';

import type {Browser} from 'webdriverio';

import {APIDEMOS_CAPS} from '../../desired.js';
import {initSession, deleteSession} from '../../helpers/session.js';

describe('Find - uiautomator', function () {
  let driver: Browser;
  before(async function () {
    driver = await initSession(APIDEMOS_CAPS);
    await driver.updateSettings({enableNotificationListener: false});
    await driver.setTimeout({implicit: 20000});
  });
  after(async function () {
    await deleteSession();
  });

  it('should find elements with a boolean argument', async function () {
    const els = await driver.$$('android=new UiSelector().clickable(true)');
    assert.ok((await els.length) >= 8);
  });
  it('should find elements with string and chained arguments', async function () {
    assert.ok((await driver.$('android=new UiSelector().description("Animation")')).elementId);
    const el = await driver.$('android=new UiSelector().clickable(true).className(android.widget.TextView).index(1)');
    assert.strictEqual(await el.getText(), 'Accessibility');
  });
  it('should return the union of multiple selector statements', async function () {
    const clickableEls = await driver.$$('android=new UiSelector().clickable(true)');
    assert.ok((await clickableEls.length) > 0);
    const notClickableEls = await driver.$$('android=new UiSelector().clickable(false)');
    assert.ok((await notClickableEls.length) > 0);
    const both = await driver.$$('android=new UiSelector().clickable(true); new UiSelector().clickable(false);');
    assert.strictEqual(await both.length, (await clickableEls.length) + (await notClickableEls.length));
  });
  it('should scroll to, and return elements using UiScrollable', async function () {
    await driver.startActivity({appPackage: 'io.appium.android.apis', appActivity: '.view.List1'});
    const scrollable = 'new UiScrollable(new UiSelector().scrollable(true).instance(0))';
    const target = 'scrollIntoView(new UiSelector().text("Beer Cheese").instance(0))';
    const el = await driver.$(`android=${scrollable}.${target}`);
    assert.strictEqual(await el.getText(), 'Beer Cheese');
    // The chained setMaxSearchSwipes variant only has to resolve to an element
    assert.ok((await driver.$(`android=${scrollable}.setMaxSearchSwipes(11).${target};`)).elementId);
  });
  it('should find an element by a unicode text', async function () {
    await driver.startActivity({appPackage: 'io.appium.android.apis', appActivity: '.text.Unicode'});
    const el = await driver.$('android=new UiSelector().text("عربي").instance(0);');
    assert.strictEqual(await el.getText(), 'عربي');
  });
  it('should not find an element which does not exist', async function () {
    await driver.setTimeout({implicit: 1000}); // expect this to fail, so no need to wait too long
    const els = await driver.$$('android=new UiSelector().description("chuckwudi")');
    assert.strictEqual(await els.length, 0);
    await driver.setTimeout({implicit: 20000}); // restore implicit wait
  });
});
