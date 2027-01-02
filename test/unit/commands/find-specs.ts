import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

const SCROLLABLE_LOCATOR =
  'new UiScrollable(new UiSelector().scrollable(true).instance(0)).scrollIntoView(new UiSelector().text("a"))';

describe('Find', function () {
  let driver: AndroidUiautomator2Driver;
  let warnStub: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    driver.uiautomator2 = {jwproxy: {command: sinon.stub().resolves({ELEMENT: 'x'})}} as any;
    warnStub = sinon.stub(driver.log, 'warn');
  });

  afterEach(function () {
    sinon.restore();
  });

  async function find(strategy: string, selector: string) {
    return await driver.doFindElementOrEls({strategy, selector, context: '', multiple: false});
  }

  it('should warn once per session about UiScrollable locators', async function () {
    await find('-android uiautomator', SCROLLABLE_LOCATOR);
    await find('-android uiautomator', SCROLLABLE_LOCATOR);
    assert.equal(warnStub.callCount, 1);
    assert.match(warnStub.firstCall.args[0], /mobile: scrollGesture/);
  });

  it('should not warn about plain UiSelector locators', async function () {
    await find('-android uiautomator', 'new UiSelector().text("a")');
    assert.equal(warnStub.callCount, 0);
  });

  it('should not warn about locators with text mentioning UiScrollable', async function () {
    await find('-android uiautomator', 'new UiSelector().text("UiScrollable")');
    assert.equal(warnStub.callCount, 0);
  });

  it('should not warn about other strategies mentioning UiScrollable', async function () {
    await find('xpath', '//*[@text="UiScrollable"]');
    assert.equal(warnStub.callCount, 0);
  });

  describe('special xpath selectors', function () {
    function proxyCall() {
      return (driver.uiautomator2.jwproxy.command as sinon.SinonStub).lastCall.args;
    }

    it('should ask the server for the first visible child of the context element', async function () {
      await driver.doFindElementOrEls({
        strategy: 'xpath',
        selector: '/*[@firstVisible="true"]',
        context: 'el1',
        multiple: false,
      });
      assert.deepEqual(proxyCall(), ['/appium/element/el1/first_visible', 'GET', {}]);
    });

    it('should accept single quotes and spaces in the first visible child selector', async function () {
      await driver.doFindElementOrEls({
        strategy: 'xpath',
        selector: "/*[@firstVisible = 'true']",
        context: 'el2',
        multiple: false,
      });
      assert.equal(proxyCall()[0], '/appium/element/el2/first_visible');
    });

    it('should keep the first visible child selector when it is part of a longer expression', async function () {
      for (const selector of [
        '/*[@firstVisible="true"]/*[@text="Settings"]',
        '//android.widget.ListView/*[@firstVisible="true"]',
        '(/*[@firstVisible="true"])[1]',
      ]) {
        await driver.doFindElementOrEls({
          strategy: 'xpath',
          selector,
          context: 'el1',
          multiple: false,
        });
        assert.equal(proxyCall()[0], '/element');
        assert.equal(proxyCall()[1], 'POST');
        assert.equal(proxyCall()[2].context, 'el1');
        assert.equal(proxyCall()[2].strategy, 'xpath');
        assert.equal(proxyCall()[2].selector, selector);
      }
      await driver.doFindElementOrEls({
        strategy: 'xpath',
        selector: '/*[@firstVisible="true"]/*[@text="Settings"]',
        context: 'el1',
        multiple: true,
      });
      assert.equal(proxyCall()[0], '/elements');
      assert.equal(proxyCall()[1], 'POST');
      assert.equal(proxyCall()[2].context, 'el1');
      assert.equal(proxyCall()[2].strategy, 'xpath');
      assert.equal(proxyCall()[2].selector, '/*[@firstVisible="true"]/*[@text="Settings"]');
    });

    it('should not use the first visible child endpoint without a context element', async function () {
      for (const context of ['', undefined as unknown as string]) {
        await driver.doFindElementOrEls({
          strategy: 'xpath',
          selector: '/*[@firstVisible="true"]',
          context,
          multiple: false,
        });
        assert.equal(proxyCall()[0], '/element');
        assert.equal(proxyCall()[1], 'POST');
        assert.equal(proxyCall()[2].strategy, 'xpath');
        assert.equal(proxyCall()[2].selector, '/*[@firstVisible="true"]');
      }
      await driver.doFindElementOrEls({
        strategy: 'xpath',
        selector: '/*[@firstVisible="true"]',
        context: '',
        multiple: true,
      });
      assert.equal(proxyCall()[0], '/elements');
      assert.equal(proxyCall()[1], 'POST');
      assert.equal(proxyCall()[2].strategy, 'xpath');
      assert.equal(proxyCall()[2].selector, '/*[@firstVisible="true"]');
    });

    it('should keep whole-selector descendant and relative firstVisible XPath forms with a context', async function () {
      for (const selector of ['//*[@firstVisible="true"]', './*[@firstVisible="true"]', './/*[@firstVisible="true"]']) {
        await driver.doFindElementOrEls({
          strategy: 'xpath',
          selector,
          context: 'el1',
          multiple: false,
        });
        assert.equal(proxyCall()[0], '/appium/element/el1/first_visible');
        assert.equal(proxyCall()[1], 'GET');

        await driver.doFindElementOrEls({
          strategy: 'xpath',
          selector,
          context: '',
          multiple: false,
        });
        assert.equal(proxyCall()[0], '/element');
        assert.equal(proxyCall()[1], 'POST');
        assert.equal(proxyCall()[2].selector, selector);
      }
    });

    it('should turn the exact scrollable selector into a predicate string', async function () {
      await driver.doFindElementOrEls({
        strategy: 'xpath',
        selector: '//*[@scrollable="true"]',
        context: '',
        multiple: true,
      });
      assert.equal(proxyCall()[0], '/elements');
      assert.equal(proxyCall()[2].strategy, '-android predicate string');
      assert.equal(proxyCall()[2].selector, 'scrollable == true');
    });

    it('should keep the scrollable selector when it is a part of a longer expression', async function () {
      for (const selector of ['(//*[@scrollable="true"])[2]', '//*[@scrollable="true"]//*[@text="A"]']) {
        await find('xpath', selector);
        assert.equal(proxyCall()[2].strategy, 'xpath');
        assert.equal(proxyCall()[2].selector, selector);
      }
    });

    it('should use the single element endpoint unless many elements are requested', async function () {
      await find('id', 'a');
      assert.equal(proxyCall()[0], '/element');
      await driver.doFindElementOrEls({strategy: 'id', selector: 'a', context: '', multiple: true});
      assert.equal(proxyCall()[0], '/elements');
    });

    it('should reject an invalid CSS selector without calling the server', async function () {
      await assert.rejects(find('css selector', '*[text'), /Invalid CSS selector/);
      sinon.assert.notCalled(driver.uiautomator2.jwproxy.command as sinon.SinonStub);
    });
  });

  describe('without UiSelector', function () {
    function lastParams() {
      return (driver.uiautomator2.jwproxy.command as sinon.SinonStub).lastCall.args[2];
    }

    it('should convert a simple CSS selector to a predicate string', async function () {
      await find('css selector', 'android.widget.Button[text="a"]');
      assert.equal(lastParams().strategy, '-android predicate string');
      assert.equal(lastParams().selector, "class == 'android.widget.Button' AND text == 'a'");
    });

    it('should convert a CSS selector to a class chain', async function () {
      await find('css selector', '*[text="a"] > android.widget.Button');
      assert.equal(lastParams().strategy, '-android class chain');
      assert.equal(lastParams().selector, "**/*[`text == 'a'`]/android.widget.Button");
      assert.equal(warnStub.callCount, 0);
    });

    it('should respect the disableIdLocatorAutocompletion setting in CSS selectors', async function () {
      driver.opts.appPackage = 'com.example';
      await find('css selector', '#submit');
      assert.equal(lastParams().selector, "resource-id == 'com.example:id/submit'");

      await driver.updateSettings({disableIdLocatorAutocompletion: true} as any);
      await find('css selector', '#submit');
      assert.equal(lastParams().selector, "resource-id == 'submit'");

      await driver.updateSettings({disableIdLocatorAutocompletion: false} as any);
      await find('css selector', '#submit');
      assert.equal(lastParams().selector, "resource-id == 'com.example:id/submit'");
    });
  });
});
