import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import {ADB} from 'appium-adb';
import {WebDriverProxy} from 'appium/driver.js';
import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';
import {UiAutomator2Server} from '../../../lib/uiautomator2-server/core.js';

const sandbox = sinon.createSandbox();

const APP_WAIT_ACTIVITY = 'io.appium.android.apis.view.*';
// getLaunchInfo() result for an app-based session with an explicit appWaitActivity
const LAUNCH_INFO = {
  appPackage: 'io.appium.android.apis',
  appActivity: 'io.appium.android.apis.ApiDemos',
  appWaitPackage: 'io.appium.android.apis',
  appWaitActivity: APP_WAIT_ACTIVITY,
};

// The command that appium-adb runs for addToDeviceIdleWhitelist() with the three helper packages,
// quoted as teen_process puts it into exec errors (shellChunks joins the per-package commands with ';')
const DOZE_WHITELIST_CMD =
  '/opt/android-sdk/platform-tools/adb -P 5037 -s emulator-5554 shell ' +
  'dumpsys deviceidle whitelist +io.appium.settings \\; ' +
  'dumpsys deviceidle whitelist +io.appium.uiautomator2.server \\; ' +
  'dumpsys deviceidle whitelist +io.appium.uiautomator2.server.test \\;';

/**
 * Checks the error that performSessionPreExecSetup() wraps a hidden api policy failure into by the parts
 * users act on (the capability that ignores the failure and the original adb error), not by its wording
 */
function assertHiddenApiPolicyError(originalMessage: string): (err: Error) => boolean {
  return (err) => {
    assert.ok(err.message.includes('appium:ignoreHiddenApiPolicyError'), err.message);
    assert.ok(err.message.includes(originalMessage), err.message);
    return true;
  };
}

/** Checks that exactly one warning was logged and that it carries the given original error text */
function assertWarnedOnceWith(warn: sinon.SinonStub, originalError: string): string {
  sinon.assert.calledOnce(warn);
  const [message] = warn.firstCall.args;
  assert.ok(message.includes(originalError), message);
  return message;
}

describe('uiautomator2-server/session', function () {
  let driver: AndroidUiautomator2Driver;
  let adb: ADB;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver({} as any, false);
    adb = new ADB();
    driver.adb = adb;
  });

  afterEach(function () {
    sandbox.restore();
  });

  describe('performSessionPreExecSetup', function () {
    let getLaunchInfo: sinon.SinonStub;
    let initDevice: sinon.SinonStub;
    let setHiddenApiPolicy: sinon.SinonStub;
    let toggleGPSLocationProvider: sinon.SinonStub;
    let defaultIME: sinon.SinonStub;

    function useApiLevel(apiLevel: number) {
      sandbox.stub(adb, 'getApiLevel').resolves(apiLevel);
    }

    beforeEach(function () {
      getLaunchInfo = sandbox.stub(driver, 'getLaunchInfo').resolves(undefined);
      initDevice = sandbox.stub(driver, 'initDevice').resolves();
      setHiddenApiPolicy = sandbox.stub(adb, 'setHiddenApiPolicy').resolves();
      toggleGPSLocationProvider = sandbox.stub(adb, 'toggleGPSLocationProvider').resolves();
      defaultIME = sandbox.stub(adb, 'defaultIME');
    });

    it('rejects API level 25 before running any preflight step', async function () {
      useApiLevel(25);
      await assert.rejects(driver.performSessionPreExecSetup(), /Android 8\.0/);
      sinon.assert.notCalled(getLaunchInfo);
      sinon.assert.notCalled(initDevice);
    });

    it('does not reject API level 26 and runs initDevice', async function () {
      useApiLevel(26);
      await driver.performSessionPreExecSetup();
      sinon.assert.calledOnceWithExactly(initDevice);
    });

    it('does not relax the hidden api policy on API level 27', async function () {
      useApiLevel(27);
      await driver.performSessionPreExecSetup();
      sinon.assert.notCalled(setHiddenApiPolicy);
    });

    it('relaxes the hidden api policy on API level 28 without ignoring errors by default', async function () {
      useApiLevel(28);
      await driver.performSessionPreExecSetup();
      sinon.assert.calledOnceWithExactly(setHiddenApiPolicy, '1', false);
    });

    it('passes ignoreHiddenApiPolicyError to the hidden api policy call', async function () {
      useApiLevel(34);
      driver.opts.ignoreHiddenApiPolicyError = true;
      await driver.performSessionPreExecSetup();
      sinon.assert.calledOnceWithExactly(setHiddenApiPolicy, '1', true);
    });

    it('wraps a hidden api policy failure into a troubleshooting error', async function () {
      useApiLevel(34);
      setHiddenApiPolicy.rejects(new Error('Permission denial: writing to settings'));
      await assert.rejects(
        driver.performSessionPreExecSetup(),
        assertHiddenApiPolicyError('Permission denial: writing to settings'),
      );
    });

    it('does not toggle the gps provider when gpsEnabled is not set', async function () {
      useApiLevel(26);
      await driver.performSessionPreExecSetup();
      sinon.assert.notCalled(toggleGPSLocationProvider);
    });

    it('enables the gps provider when gpsEnabled is true', async function () {
      useApiLevel(26);
      driver.opts.gpsEnabled = true;
      await driver.performSessionPreExecSetup();
      sinon.assert.calledOnceWithExactly(toggleGPSLocationProvider, true);
    });

    it('disables the gps provider when gpsEnabled is false', async function () {
      useApiLevel(26);
      driver.opts.gpsEnabled = false;
      await driver.performSessionPreExecSetup();
      sinon.assert.calledOnceWithExactly(toggleGPSLocationProvider, false);
    });

    it('remembers the original IME when hideKeyboard is set', async function () {
      useApiLevel(26);
      driver.opts.hideKeyboard = true;
      defaultIME.resolves('com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME');
      await driver.performSessionPreExecSetup();
      assert.equal(driver._originalIme, 'com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME');
    });

    it('does not read the IME when hideKeyboard is not set', async function () {
      useApiLevel(26);
      await driver.performSessionPreExecSetup();
      sinon.assert.notCalled(defaultIME);
    });

    it('waits for the pending preflight steps before throwing the hidden api policy failure', async function () {
      useApiLevel(34);
      driver.opts.gpsEnabled = true;
      setHiddenApiPolicy.rejects(new Error('device offline'));
      toggleGPSLocationProvider.rejects(new Error('location provider unavailable'));
      let finishInitDevice!: () => void;
      initDevice.returns(new Promise<void>((resolve) => (finishInitDevice = resolve)));
      let settled = false;
      const setup = driver.performSessionPreExecSetup().finally(() => (settled = true));
      setup.catch(() => {});
      await new Promise(setImmediate);
      assert.equal(settled, false);

      finishInitDevice();
      await assert.rejects(setup, assertHiddenApiPolicyError('device offline'));
    });

    it('merges the launch info into opts and returns it', async function () {
      useApiLevel(26);
      Object.assign(driver.opts, {app: '/tmp/ApiDemos-debug.apk', appWaitActivity: APP_WAIT_ACTIVITY});
      getLaunchInfo.resolves(LAUNCH_INFO);
      assert.deepEqual(await driver.performSessionPreExecSetup(), LAUNCH_INFO);
      const {app, appPackage, appActivity, appWaitPackage, appWaitActivity} = driver.opts;
      assert.deepEqual(
        {app, appPackage, appActivity, appWaitPackage, appWaitActivity},
        {app: '/tmp/ApiDemos-debug.apk', ...LAUNCH_INFO},
      );
    });
  });

  describe('startUiAutomator2Session', function () {
    const CAPS = {
      platformName: 'Android',
      platformVersion: '14.0',
      app: '/tmp/ApiDemos-debug.apk',
      appWaitActivity: APP_WAIT_ACTIVITY,
    } as any;
    const SESSION_CAPS = {...CAPS, deviceName: 'emulator-5554', deviceUDID: 'emulator-5554'};
    const APP_CAPS = {appPackage: 'io.appium.android.apis', appActivity: 'io.appium.android.apis.ApiDemos'};
    const DEVICE_DETAILS = {
      pixelRatio: '2.625',
      statBarHeight: 63,
      viewportRect: {left: 0, top: 63, width: 1080, height: 2337},
      deviceApiLevel: 34,
      platformVersion: '14',
      deviceManufacturer: 'Google',
      deviceModel: 'sdk_gphone64_x86_64',
      deviceScreenSize: '1080x2400',
      deviceScreenDensity: '420',
    };
    let preExec: sinon.SinonStub;
    let execution: sinon.SinonStub;
    let postExec: sinon.SinonStub;
    let getDeviceDetails: sinon.SinonStub;

    beforeEach(function () {
      adb.curDeviceId = 'emulator-5554';
      driver.opts.udid = 'emulator-5554';
      preExec = sandbox.stub(driver, 'performSessionPreExecSetup').resolves(LAUNCH_INFO);
      execution = sandbox.stub(driver, 'performSessionExecution').resolves();
      postExec = sandbox.stub(driver, 'performSessionPostExecSetup').resolves();
      getDeviceDetails = sandbox.stub(driver, 'getDeviceDetails').resolves(DEVICE_DETAILS);
    });

    it('rejects when the ADB curDeviceId is empty', async function () {
      adb.curDeviceId = undefined;
      await assert.rejects(driver.startUiAutomator2Session(CAPS), /curDeviceId/);
      sinon.assert.notCalled(execution);
    });

    it('rejects when the udid option is not set', async function () {
      driver.opts.udid = undefined;
      await assert.rejects(driver.startUiAutomator2Session(CAPS), /UDID/);
      sinon.assert.notCalled(execution);
    });

    it('fills only appPackage and appActivity from the launch info, fetches device details and runs post-exec setup after the session execution and lets device details override caps', async function () {
      assert.deepEqual(await driver.startUiAutomator2Session(CAPS), {
        ...SESSION_CAPS,
        ...APP_CAPS,
        ...DEVICE_DETAILS,
      });
      sinon.assert.calledOnceWithExactly(execution, {...SESSION_CAPS, ...APP_CAPS});
      sinon.assert.calledOnceWithExactly(postExec);
      sinon.assert.callOrder(execution, postExec);
      // device details are read from the started server session
      sinon.assert.callOrder(execution, getDeviceDetails);
    });

    it('does not add app capabilities when there is no launch info', async function () {
      preExec.resolves(undefined);
      await driver.startUiAutomator2Session(CAPS);
      sinon.assert.calledOnceWithExactly(execution, SESSION_CAPS);
    });

    it('only warns and omits device details when they cannot be fetched', async function () {
      const warn = sandbox.stub(driver.log, 'warn');
      getDeviceDetails.rejects(new Error('socket hang up'));
      assert.deepEqual(await driver.startUiAutomator2Session(CAPS), {...SESSION_CAPS, ...APP_CAPS});
      assertWarnedOnceWith(warn, 'socket hang up');
    });
  });

  describe('initUiAutomator2Server', function () {
    let installServerApk: sinon.SinonStub;
    let addToDeviceIdleWhitelist: sinon.SinonStub;

    beforeEach(function () {
      driver.systemPort = 8201;
      installServerApk = sandbox.stub(UiAutomator2Server.prototype, 'installServerApk').resolves();
      addToDeviceIdleWhitelist = sandbox.stub(adb, 'addToDeviceIdleWhitelist').resolves(true);
    });

    it('creates the server proxy for the remote ADB host and the allocated system port', async function () {
      driver.opts.remoteAdbHost = '192.168.1.20';
      const server = await driver.initUiAutomator2Server();
      assert.equal(driver.uiautomator2, server);
      assert.deepEqual(
        {server: server.jwproxy.server, port: server.jwproxy.port},
        {server: '192.168.1.20', port: 8201},
      );
    });

    it('builds the server from the session options and binds the proxy methods to it', async function () {
      const command = sandbox.stub(WebDriverProxy.prototype, 'command').resolves({ready: true});
      const proxyReqRes = sandbox.stub(WebDriverProxy.prototype, 'proxyReqRes').resolves();
      Object.assign(driver.opts, {uiautomator2ServerReadTimeout: 300000, disableWindowAnimation: true});
      driver.basePath = '/wd/hub';
      const server = await driver.initUiAutomator2Server();
      assert.deepEqual(
        {timeout: server.jwproxy.timeout, reqBasePath: server.jwproxy.reqBasePath},
        {timeout: 300000, reqBasePath: '/wd/hub'},
      );
      // @ts-expect-error - private field
      assert.equal(server.disableWindowAnimation, true);
      // @ts-expect-error - private field
      assert.equal(server.adb, adb);

      const {proxyCommand: driverProxyCommand, proxyReqRes: driverProxyReqRes} = driver;
      assert.ok(driverProxyCommand && driverProxyReqRes);
      assert.deepEqual(await driverProxyCommand('/status', 'GET'), {ready: true});
      sinon.assert.calledOnceWithExactly(command, '/status', 'GET');
      assert.equal(command.lastCall.thisValue, server.jwproxy);
      const req = {} as any;
      const res = {} as any;
      await driverProxyReqRes(req, res);
      sinon.assert.calledOnceWithExactly(proxyReqRes, req, res);
      assert.equal(proxyReqRes.lastCall.thisValue, server.jwproxy);
    });

    it('installs the server with the configured timeout and adds all helper packages to the Doze whitelist', async function () {
      driver.opts.uiautomator2ServerInstallTimeout = 45000;
      await driver.initUiAutomator2Server();
      sinon.assert.calledOnceWithExactly(installServerApk, 45000);
      sinon.assert.calledOnceWithExactly(
        addToDeviceIdleWhitelist,
        'io.appium.settings',
        'io.appium.uiautomator2.server',
        'io.appium.uiautomator2.server.test',
      );
      sinon.assert.callOrder(installServerApk, addToDeviceIdleWhitelist);
    });

    it('skips the installation and the Doze whitelist when skipServerInstallation is set', async function () {
      driver.opts.skipServerInstallation = true;
      await driver.initUiAutomator2Server();
      sinon.assert.notCalled(installServerApk);
      sinon.assert.notCalled(addToDeviceIdleWhitelist);
    });

    it('only warns with the stderr when the Doze whitelist cannot be updated', async function () {
      const warn = sandbox.stub(driver.log, 'warn');
      addToDeviceIdleWhitelist.rejects(
        Object.assign(
          new Error(
            `Error executing adbExec. Original error: 'Command '${DOZE_WHITELIST_CMD}' exited with code 1'; ` +
              `Command output: error: device offline`,
          ),
          {stdout: '', stderr: 'error: device offline', code: 1},
        ),
      );
      await driver.initUiAutomator2Server();
      const message = assertWarnedOnceWith(warn, 'error: device offline');
      assert.ok(!message.includes(DOZE_WHITELIST_CMD), message);
    });

    it('only warns with the error message when a timed out Doze whitelist call has an empty stderr', async function () {
      const warn = sandbox.stub(driver.log, 'warn');
      const err = Object.assign(
        new Error(
          `Error executing adbExec. Original error: 'Command '${DOZE_WHITELIST_CMD}' timed out after 20000ms'. ` +
            `Try to increase the 20000ms adb execution timeout represented by 'adbExecTimeout' capability`,
        ),
        {stdout: '', stderr: '', code: null},
      );
      addToDeviceIdleWhitelist.rejects(err);
      await driver.initUiAutomator2Server();
      assertWarnedOnceWith(warn, err.message);
    });
  });

  describe('requireUiautomator2', function () {
    it('throws when the server is not initialized', function () {
      assert.throws(() => driver.requireUiautomator2(), /not initialized/);
    });

    it('returns the initialized server', function () {
      const server = {} as UiAutomator2Server;
      driver.uiautomator2 = server;
      assert.equal(driver.requireUiautomator2(), server);
    });
  });
});
