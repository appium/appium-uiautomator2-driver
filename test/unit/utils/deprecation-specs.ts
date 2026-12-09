import assert from 'node:assert/strict';
import {afterEach, describe, it} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';
import {warnIfUiAutomatorScrollStrategy, warnIfUiScrollableLocator} from '../../../lib/utils/deprecation.js';

const UIAUTOMATOR_STRATEGY = '-android uiautomator';

describe('utils/deprecation', function () {
  afterEach(function () {
    sinon.restore();
  });

  function createDriver() {
    const driver = new AndroidUiautomator2Driver();
    const warnStub = sinon.stub(driver.log, 'warn');
    return {driver, warnStub};
  }

  it('emits a single warning per session across locators and the scroll strategy', function () {
    const {driver, warnStub} = createDriver();

    warnIfUiAutomatorScrollStrategy(driver, UIAUTOMATOR_STRATEGY);
    warnIfUiScrollableLocator(driver, UIAUTOMATOR_STRATEGY, 'new UiScrollable(new UiSelector())');
    warnIfUiAutomatorScrollStrategy(driver, UIAUTOMATOR_STRATEGY);

    assert.equal(warnStub.callCount, 1);
    assert.match(warnStub.firstCall.args[0], /migrating-from-uiscrollable/);
  });

  it('detects UiScrollable constructors regardless of surrounding whitespace', function () {
    for (const selector of [
      'new  UiScrollable(new UiSelector())',
      'new\nUiScrollable (new UiSelector())',
      '\tnew UiScrollable\t(new UiSelector())',
    ]) {
      const {driver, warnStub} = createDriver();
      warnIfUiScrollableLocator(driver, UIAUTOMATOR_STRATEGY, selector);
      assert.equal(warnStub.callCount, 1, selector);
    }
  });

  it('ignores identifiers that only resemble the UiScrollable constructor', function () {
    for (const selector of [
      'new MyUiScrollable(new UiSelector())',
      'new UiScrollableHelper(new UiSelector())',
      'renew UiScrollable(new UiSelector())',
      'UiScrollable(new UiSelector())',
    ]) {
      const {driver, warnStub} = createDriver();
      warnIfUiScrollableLocator(driver, UIAUTOMATOR_STRATEGY, selector);
      assert.equal(warnStub.callCount, 0, selector);
    }
  });
});
