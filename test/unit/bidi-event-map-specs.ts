import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {AndroidDriver} from 'appium-android-driver';

import {bidiEventMap} from '../../lib/bidi-event-map.js';
import {AndroidUiautomator2Driver} from '../../lib/driver.js';

describe('BiDi event map', function () {
  it('should extend the events of the Android driver', function () {
    for (const [module, events] of Object.entries(AndroidDriver.newBidiEvents ?? {})) {
      assert.deepEqual(bidiEventMap[module], events);
    }
  });

  it('should declare the context update event of the driver', function () {
    assert.deepEqual(bidiEventMap['appium:uiautomator2'], {contextUpdated: {}});
  });

  it('should be exposed by the driver class', function () {
    assert.equal(AndroidUiautomator2Driver.newBidiEvents, bidiEventMap);
  });
});
