import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import {ADB} from 'appium-adb';
import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('General', function () {
  let driver: AndroidUiautomator2Driver;
  let mockDriver: sinon.SinonMock;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    mockDriver = sinon.mock(driver);
  });

  afterEach(function () {
    mockDriver.verify();
  });

  describe('getWindowRect', function () {
    it('should get window size', async function () {
      mockDriver.expects('getWindowSize').once().returns({width: 300, height: 400});
      const result = await driver.getWindowRect();
      assert.deepStrictEqual(result, {
        width: 300,
        height: 400,
        x: 0,
        y: 0,
      });
    });
  });

  describe('mobile command', function () {
    it('should raise error on non-existent mobile command', async function () {
      await assert.rejects(driver.execute('mobile: fruta', {}), /Unsupported/);
    });
  });

  describe('mobile: getDeclaredOrientation', function () {
    it('should proxy to the declared_orientation endpoint', async function () {
      const commandStub = sinon.stub().resolves('SCREEN_ORIENTATION_PORTRAIT');
      driver.uiautomator2 = {
        jwproxy: {
          command: commandStub,
        },
      } as any;
      const result = await driver.execute('mobile: getDeclaredOrientation', {});
      assert.equal(result, 'SCREEN_ORIENTATION_PORTRAIT');
      sinon.assert.calledOnceWithExactly(commandStub, '/appium/device/declared_orientation', 'GET', {});
    });
  });

  describe('mobile: sensorSet', function () {
    // note: this test does not depend on whether or not isEmulator returns
    // true, because the "am I an emulator?" check happens in the sensorSet
    // implementation, which is stubbed out.
    it('should call sensorSet', async function () {
      mockDriver.expects('sensorSet').once().withArgs('acceleration', '0:9.77631:0.812349');
      await driver.execute('mobile: sensorSet', {
        sensorType: 'acceleration',
        value: '0:9.77631:0.812349',
      });
    });
  });

  describe('mobile: sensorGet', function () {
    it('should call sensorGet and return its value', async function () {
      mockDriver.expects('sensorGet').once().withExactArgs('acceleration').resolves([0, 9.77631, 0.812349]);
      assert.deepStrictEqual(
        await driver.execute('mobile: sensorGet', {sensorType: 'acceleration'}),
        [0, 9.77631, 0.812349],
      );
    });
  });

  describe('mobile: shake', function () {
    let adb: ADB;
    let mockAdb: sinon.SinonMock;

    beforeEach(function () {
      adb = new ADB();
      mockAdb = sinon.mock(adb);
      driver.adb = adb;
    });

    afterEach(function () {
      mockAdb.verify();
    });

    it('should shake the emulator with the default duration', async function () {
      mockDriver.expects('isEmulator').once().returns(true);
      mockAdb.expects('shake').once().withExactArgs({}).resolves();
      await driver.execute('mobile: shake', {});
    });
    for (const durationMs of [500, 6000, 60000]) {
      it(`should pass durationMs ${durationMs} to the shake`, async function () {
        mockDriver.expects('isEmulator').once().returns(true);
        mockAdb.expects('shake').once().withExactArgs({durationMs}).resolves();
        await driver.execute('mobile: shake', {durationMs});
      });
    }
    it('should reject real devices', async function () {
      mockDriver.expects('isEmulator').once().returns(false);
      mockAdb.expects('shake').never();
      await assert.rejects(driver.execute('mobile: shake', {}), /only available for emulators/);
    });
    for (const durationMs of [0, -1, 500.5, '3000', 100, 499, 60001, 3600000]) {
      it(`should reject durationMs ${JSON.stringify(durationMs)}`, async function () {
        mockDriver.expects('isEmulator').once().returns(true);
        mockAdb.expects('shake').never();
        await assert.rejects(driver.execute('mobile: shake', {durationMs}), /durationMs/);
      });
    }
  });

  describe('mobile: installMultipleApks', function () {
    let adb: ADB;
    let mockHelpers: sinon.SinonMock;
    let mockAdb: sinon.SinonMock;

    beforeEach(function () {
      adb = new ADB();
      mockAdb = sinon.mock(adb);

      driver = new AndroidUiautomator2Driver();
      driver.adb = adb;

      // `driver.helpers` is a frozen ES module namespace object shared across instances, so it
      // can't be stubbed in place - swap in a mutable shallow copy on this instance first.
      driver.helpers = {...driver.helpers};
      mockHelpers = sinon.mock(driver.helpers);
      mockHelpers.expects('configureApp').returns('/path/to/test/apk.apk');
    });

    afterEach(function () {
      mockHelpers.restore();
      mockAdb.verify();
    });

    it('should call mobileInstallMultipleApks', async function () {
      mockAdb.expects('installMultipleApks').once().withExactArgs(['/path/to/test/apk.apk'], undefined);
      await driver.execute('mobile: installMultipleApks', {apks: ['/path/to/test/apk.apk']});
    });

    it('should reject if no apks were given', async function () {
      await assert.rejects(driver.execute('mobile: installMultipleApks', {apks: []}), /No apks are given to install/);
    });

    it('should reject with default args', async function () {
      await assert.rejects(driver.execute('mobile: installMultipleApks'));
    });
  });
});
