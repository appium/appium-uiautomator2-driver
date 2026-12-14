import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../lib/driver.js';
import {UiAutomator2Server} from '../../lib/uiautomator2-server/core.js';

describe('UiAutomator2 session', function () {
  let driver: AndroidUiautomator2Driver;
  let adb: Record<string, sinon.SinonStub>;
  let warn: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    adb = {
      getApiLevel: sinon.stub().resolves(34),
      setHiddenApiPolicy: sinon.stub().resolves(),
      toggleGPSLocationProvider: sinon.stub().resolves(),
      defaultIME: sinon.stub().resolves('ime/.Main'),
      isAnimationOn: sinon.stub().resolves(false),
      addToDeviceIdleWhitelist: sinon.stub().resolves(),
      removePortForward: sinon.stub().resolves(),
      adbExec: sinon.stub().resolves(''),
    };
    driver.adb = adb as any;
    sinon.stub(driver, 'getLaunchInfo').resolves(undefined as any);
    sinon.stub(driver, 'initDevice').resolves();
    warn = sinon.stub(driver.log, 'warn');
    sinon.stub(driver.log, 'info');
    sinon.stub(driver.log, 'debug');
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('performSessionPreExecSetup', function () {
    it('rejects devices older than Android 8', async function () {
      adb.getApiLevel.resolves(25);
      await assert.rejects(driver.performSessionPreExecSetup(), /only supports Android 8\.0/);
      sinon.assert.notCalled(adb.setHiddenApiPolicy);
    });

    it('relaxes the hidden api policy only on Android 9+', async function () {
      adb.getApiLevel.resolves(27);
      await driver.performSessionPreExecSetup();
      sinon.assert.notCalled(adb.setHiddenApiPolicy);

      adb.getApiLevel.resolves(28);
      driver.opts.ignoreHiddenApiPolicyError = true;
      await driver.performSessionPreExecSetup();
      sinon.assert.calledOnceWithExactly(adb.setHiddenApiPolicy, '1', true);
    });

    it('explains how to ignore a hidden api policy failure', async function () {
      adb.setHiddenApiPolicy.rejects(new Error('denied'));
      await assert.rejects(driver.performSessionPreExecSetup(), /ignoreHiddenApiPolicyError.*Original error: denied/);
    });

    it('toggles gps only if the capability is set, including false', async function () {
      await driver.performSessionPreExecSetup();
      sinon.assert.notCalled(adb.toggleGPSLocationProvider);

      driver.opts.gpsEnabled = false;
      await driver.performSessionPreExecSetup();
      sinon.assert.calledOnceWithExactly(adb.toggleGPSLocationProvider, false);
    });

    it('remembers the default IME if the keyboard is to be hidden', async function () {
      driver.opts.hideKeyboard = true;
      await driver.performSessionPreExecSetup();
      assert.equal(driver._originalIme, 'ime/.Main');
    });

    it('merges the launch info into the session options and returns it', async function () {
      const info = {appPackage: 'com.example', appActivity: '.Main'};
      (driver.getLaunchInfo as sinon.SinonStub).resolves(info);
      assert.deepEqual(await driver.performSessionPreExecSetup(), info);
      assert.equal(driver.opts.appPackage, 'com.example');
      assert.equal(driver.opts.appActivity, '.Main');
    });

    describe('accessibility events service', function () {
      let setState: sinon.SinonStub;

      beforeEach(function () {
        setState = sinon.stub().resolves(true);
        sinon.stub(driver, 'settingsApp').get(() => ({setAccessibilityEventsServiceState: setState}));
      });

      it('is left alone by default', async function () {
        await driver.performSessionPreExecSetup();
        sinon.assert.notCalled(setState);
      });

      it('is enabled on request and the previous state is kept', async function () {
        driver.opts.enableAccessibilityEventsService = true;
        await driver.performSessionPreExecSetup();
        sinon.assert.calledOnceWithExactly(setState, true);
        assert.equal(driver._wasAccessibilityEventsServiceEnabled, true);
      });

      it('fails the setup if it cannot be enabled', async function () {
        driver.opts.enableAccessibilityEventsService = true;
        setState.rejects(new Error('boom'));
        await assert.rejects(driver.performSessionPreExecSetup(), /Cannot enable the accessibility service.*boom/);
      });
    });

    it('waits for all the steps and reports the first failure', async function () {
      let finishDevice!: () => void;
      (driver.initDevice as sinon.SinonStub).returns(new Promise<void>((resolve) => (finishDevice = resolve)));
      adb.getApiLevel.resolves(28);
      adb.setHiddenApiPolicy.rejects(new Error('denied'));
      let settled = false;
      const result = driver.performSessionPreExecSetup().finally(() => (settled = true));
      result.catch(() => {});
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(settled, false, 'the pending step must not be abandoned');
      finishDevice();
      await assert.rejects(result, /Hidden API policy/);
    });
  });

  describe('performSessionExecution animation handling', function () {
    let server: sinon.SinonStubbedInstance<UiAutomator2Server>;
    let setAnimationState: sinon.SinonStub;

    beforeEach(function () {
      server = sinon.createStubInstance(UiAutomator2Server);
      sinon.stub(driver, 'initUiAutomator2Server').resolves(server);
      sinon.stub(driver, 'initAUT').resolves();
      setAnimationState = sinon.stub().resolves();
      sinon.stub(driver, 'settingsApp').get(() => ({setAnimationState}));
      driver.opts.disableWindowAnimation = true;
    });

    it('disables the animation via settings below Android 8 if it is on', async function () {
      adb.getApiLevel.resolves(25);
      adb.isAnimationOn.resolves(true);
      await driver.performSessionExecution({});
      sinon.assert.calledOnceWithExactly(setAnimationState, false);
      assert.equal(driver._wasWindowAnimationDisabled, true);
      assert.equal(driver.jwpProxyActive, true);
    });

    it('leaves the animation alone if it is already off', async function () {
      adb.getApiLevel.resolves(25);
      await driver.performSessionExecution({});
      sinon.assert.notCalled(setAnimationState);
      assert.notEqual(driver._wasWindowAnimationDisabled, true);
    });

    it('does not touch the animation settings on Android 8+', async function () {
      adb.isAnimationOn.resolves(true);
      await driver.performSessionExecution({});
      sinon.assert.notCalled(setAnimationState);
    });

    it('does not activate the proxy if the server fails to start', async function () {
      server.startSession.rejects(new Error('no server'));
      await assert.rejects(driver.performSessionExecution({}), /no server/);
      assert.notEqual(driver.jwpProxyActive, true);
    });
  });

  describe('performSessionPostExecSetup', function () {
    let unlock: sinon.SinonStub;
    let ensureAppStarts: sinon.SinonStub;
    let startChromeSession: sinon.SinonStub;
    let setOrientation: sinon.SinonStub;
    let setContext: sinon.SinonStub;
    let notify: sinon.SinonStub;

    beforeEach(function () {
      unlock = sinon.stub(driver, 'unlock').resolves();
      ensureAppStarts = sinon.stub(driver, 'ensureAppStarts').resolves();
      startChromeSession = sinon.stub(driver, 'startChromeSession').resolves();
      setOrientation = sinon.stub(driver, 'setOrientation').resolves();
      setContext = sinon.stub(driver, 'setContext').resolves();
      notify = sinon.stub(driver, 'notifyBiDiContextChange').resolves();
      sinon.stub(driver, 'getCurrentContext').resolves('WEBVIEW_x' as any);
    });

    it('unlocks the device unless skipUnlock is set', async function () {
      await driver.performSessionPostExecSetup();
      sinon.assert.calledOnce(unlock);

      driver.opts.skipUnlock = true;
      await driver.performSessionPostExecSetup();
      sinon.assert.calledOnce(unlock);
    });

    it('starts the app only if autoLaunch is on and the package is known', async function () {
      driver.opts.autoLaunch = true;
      await driver.performSessionPostExecSetup();
      sinon.assert.notCalled(ensureAppStarts);

      driver.opts.appPackage = 'com.example';
      await driver.performSessionPostExecSetup();
      sinon.assert.calledOnce(ensureAppStarts);
    });

    it('starts a chromedriver session instead of the app in a browser session', async function () {
      sinon.stub(driver, 'isChromeSession').get(() => true);
      driver.opts.autoLaunch = true;
      driver.opts.appPackage = 'com.example';
      await driver.performSessionPostExecSetup();
      sinon.assert.calledOnce(startChromeSession);
      sinon.assert.notCalled(ensureAppStarts);
    });

    it('sets the initial orientation if requested', async function () {
      await driver.performSessionPostExecSetup();
      sinon.assert.notCalled(setOrientation);

      driver.opts.orientation = 'LANDSCAPE';
      await driver.performSessionPostExecSetup();
      sinon.assert.calledOnceWithExactly(setOrientation, 'LANDSCAPE');
    });

    it('enters the default webview if autoWebview is on', async function () {
      sinon.stub(driver, 'defaultWebviewName').returns('WEBVIEW_com.example');
      driver.opts.autoWebview = true;
      await driver.performSessionPostExecSetup();
      sinon.assert.calledOnceWithExactly(setContext, 'WEBVIEW_com.example');
    });

    it('announces the initial context only if it is the native one', async function () {
      await driver.performSessionPostExecSetup();
      sinon.assert.notCalled(notify);

      (driver.getCurrentContext as sinon.SinonStub).resolves(driver.defaultContextName());
      await driver.performSessionPostExecSetup();
      sinon.assert.calledOnce(notify);
    });
  });

  describe('startUiAutomator2Session', function () {
    let execution: sinon.SinonStub;

    beforeEach(function () {
      sinon.stub(driver, 'performSessionPreExecSetup').resolves(undefined);
      execution = sinon.stub(driver, 'performSessionExecution').resolves();
      sinon.stub(driver, 'performSessionPostExecSetup').resolves();
      sinon.stub(driver, 'getDeviceDetails').resolves({platformVersion: '14'} as any);
      adb.curDeviceId = 'emulator-5554' as any;
      driver.opts.udid = 'emulator-5554';
    });

    it('requires the device name', async function () {
      adb.curDeviceId = '' as any;
      await assert.rejects(driver.startUiAutomator2Session({} as any), /Could not determine device name/);
      sinon.assert.notCalled(execution);
    });

    it('requires the device udid', async function () {
      driver.opts.udid = undefined;
      await assert.rejects(driver.startUiAutomator2Session({} as any), /UDID is not set/);
    });

    it('returns the capabilities extended with the device info and details', async function () {
      const caps = await driver.startUiAutomator2Session({platformName: 'Android'} as any);
      assert.deepEqual(caps, {
        platformName: 'Android',
        deviceName: 'emulator-5554',
        deviceUDID: 'emulator-5554',
        platformVersion: '14',
      });
      assert.equal(execution.firstCall.args[0].deviceUDID, 'emulator-5554');
    });

    it('fills in the app package and activity from the launch info only if missing', async function () {
      (driver.performSessionPreExecSetup as sinon.SinonStub).resolves({
        appPackage: 'com.detected',
        appActivity: '.Detected',
      });
      await driver.startUiAutomator2Session({appPackage: 'com.requested'} as any);
      const passed = execution.firstCall.args[0];
      assert.equal(passed.appPackage, 'com.requested');
      assert.equal(passed.appActivity, '.Detected');
    });

    it('survives a failure to fetch the device details', async function () {
      (driver.getDeviceDetails as sinon.SinonStub).rejects(new Error('no details'));
      const caps = await driver.startUiAutomator2Session({} as any);
      assert.deepEqual(caps, {deviceName: 'emulator-5554', deviceUDID: 'emulator-5554'});
      assert.match(warn.firstCall.args[0], /Cannot fetch device details.*no details/);
    });
  });

  describe('initUiAutomator2Server', function () {
    let install: sinon.SinonStub;

    beforeEach(function () {
      install = sinon.stub(UiAutomator2Server.prototype, 'installServerApk').resolves();
      driver.systemPort = 8201;
    });

    it('creates the server client and wires the proxy methods', async function () {
      const server = await driver.initUiAutomator2Server();
      assert.equal(driver.uiautomator2, server);
      assert.equal(driver.requireUiautomator2(), server);
      assert.equal(typeof driver.proxyReqRes, 'function');
      assert.equal(typeof driver.proxyCommand, 'function');
    });

    it('installs the server and whitelists the packages in Doze', async function () {
      driver.opts.uiautomator2ServerInstallTimeout = 12345;
      await driver.initUiAutomator2Server();
      sinon.assert.calledOnceWithExactly(install, 12345);
      sinon.assert.calledOnce(adb.addToDeviceIdleWhitelist);
      assert.equal(adb.addToDeviceIdleWhitelist.firstCall.args.length, 3);
    });

    it('only warns if the Doze whitelist cannot be updated', async function () {
      adb.addToDeviceIdleWhitelist.rejects(Object.assign(new Error('x'), {stderr: 'not allowed'}));
      await driver.initUiAutomator2Server();
      assert.match(warn.lastCall.args[0], /Doze whitelist.*not allowed/);
    });

    it('does not install anything if skipServerInstallation is set', async function () {
      driver.opts.skipServerInstallation = true;
      await driver.initUiAutomator2Server();
      sinon.assert.notCalled(install);
      sinon.assert.notCalled(adb.addToDeviceIdleWhitelist);
    });

    describe('accessibility service suppression', function () {
      const suppressed = (server: UiAutomator2Server) => (server as any).disableSuppressAccessibilityService;

      it('is not suppressed if the events service is enabled', async function () {
        driver.opts.enableAccessibilityEventsService = true;
        assert.equal(suppressed(await driver.initUiAutomator2Server()), true);
      });

      it('follows the explicit capability over the events service', async function () {
        driver.opts.enableAccessibilityEventsService = true;
        driver.opts.disableSuppressAccessibilityService = false;
        assert.equal(suppressed(await driver.initUiAutomator2Server()), false);
      });

      it('is left to the server default otherwise', async function () {
        assert.equal(suppressed(await driver.initUiAutomator2Server()), undefined);
      });
    });
  });

  describe('requireUiautomator2', function () {
    it('fails if the server has not been initialized', function () {
      assert.throws(() => driver.requireUiautomator2(), /UiAutomator2 server is not initialized/);
    });
  });

  describe('MJPEG server port', function () {
    beforeEach(function () {
      // A non-loopback host skips the check of the local port, so the tests do not depend on the machine
      driver.opts.remoteAdbHost = 'adb.example.test';
    });

    it('is not forwarded or released if it was not requested', async function () {
      await driver.allocateMjpegServerPort();
      await driver.releaseMjpegServerPort();
      sinon.assert.notCalled(adb.adbExec);
      sinon.assert.notCalled(adb.removePortForward);
    });

    it('is forwarded and released by the session', async function () {
      driver.opts.mjpegServerPort = 8250;
      await driver.allocateMjpegServerPort();
      assert.equal(driver.mjpegServerPort, 8250);
      sinon.assert.calledOnceWithExactly(adb.adbExec, ['forward', '--no-rebind', 'tcp:8250', 'tcp:7810']);
      await driver.releaseMjpegServerPort();
      sinon.assert.calledOnceWithExactly(adb.removePortForward, 8250);
      assert.equal(driver.mjpegServerPort, undefined);
    });

    it('reports an unavailable requested port', async function () {
      driver.opts.mjpegServerPort = 8250;
      adb.adbExec.rejects(new Error('cannot rebind existing socket'));
      await assert.rejects(driver.allocateMjpegServerPort(), /mjpegServerPort #8250 is unavailable/);
    });
  });
});
