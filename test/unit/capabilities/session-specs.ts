import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {validateSessionCapabilities} from '../../../lib/capabilities/session.js';
import type {Uiautomator2DriverCaps} from '../../../lib/capabilities/types.js';

describe('validateSessionCapabilities', function () {
  function validate(caps: Partial<Uiautomator2DriverCaps>) {
    validateSessionCapabilities(caps as Uiautomator2DriverCaps);
  }

  it('should accept different or omitted ports', function () {
    validate({});
    validate({systemPort: 8200});
    validate({mjpegServerPort: 7810});
    validate({systemPort: 8200, mjpegServerPort: 7810});
  });
  it('should reject equal systemPort and mjpegServerPort', function () {
    assert.throws(() => validate({systemPort: 8200, mjpegServerPort: 8200}), /must use different ports.*8200/);
  });
});
