import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {AndroidUiautomator2Driver} from '../../lib/driver.js';

describe('method maps', function () {
  const driver = new AndroidUiautomator2Driver() as unknown as Record<string, unknown>;

  it('should map every route to a driver method', function () {
    const missing: string[] = [];
    for (const [route, methods] of Object.entries(AndroidUiautomator2Driver.newMethodMap)) {
      for (const [httpMethod, {command}] of Object.entries(methods)) {
        if (typeof driver[command] !== 'function') {
          missing.push(`${httpMethod} ${route}: ${command}`);
        }
      }
    }
    assert.deepEqual(missing, []);
  });

  it('should map every execute method to a driver method', function () {
    const missing = Object.entries(AndroidUiautomator2Driver.executeMethodMap)
      .filter(([, {command}]) => typeof driver[command] !== 'function')
      .map(([script, {command}]) => `${script}: ${command}`);
    assert.deepEqual(missing, []);
  });
});
