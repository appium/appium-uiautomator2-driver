import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';
import {runSessionStartup} from '../../../lib/session-claim/session-startup.js';
import {UiAutomator2Server} from '../../../lib/uiautomator2-server/core.js';

describe('uiautomator2-server/session lifecycle', function () {
  let driver: AndroidUiautomator2Driver;
  let adb: Record<string, sinon.SinonStub>;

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
    sinon.stub(driver.log, 'warn');
    sinon.stub(driver.log, 'info');
    sinon.stub(driver.log, 'debug');
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('performSessionPreExecSetup', function () {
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

      it('is left alone if the session was deleted during the device initialization', async function () {
        const startup = new AbortController();
        driver.opts.enableAccessibilityEventsService = true;
        (driver.initDevice as sinon.SinonStub).callsFake(async () => startup.abort(new Error('deleted')));
        await assert.rejects(
          runSessionStartup(startup.signal, () => driver.performSessionPreExecSetup()),
          /deleted/,
        );
        sinon.assert.notCalled(setState);
      });

      it('fails the setup if it cannot be enabled', async function () {
        driver.opts.enableAccessibilityEventsService = true;
        setState.rejects(new Error('boom'));
        await assert.rejects(driver.performSessionPreExecSetup(), /Cannot enable the accessibility service.*boom/);
      });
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

    it('does not start the server if the session was deleted while it was being installed', async function () {
      const startup = new AbortController();
      (driver.initUiAutomator2Server as sinon.SinonStub).callsFake(async () => {
        startup.abort(new Error('deleted'));
        return server;
      });
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.performSessionExecution({})),
        /deleted/,
      );
      sinon.assert.notCalled(server.startSession);
      assert.notEqual(driver.jwpProxyActive, true);
    });

    it('does not reserve the MJPEG port if the session was deleted during the system port reservation', async function () {
      const startup = new AbortController();
      sinon.stub(driver, 'allocateSystemPort').callsFake(async () => startup.abort(new Error('deleted')));
      const allocateMjpegServerPort = sinon.stub(driver, 'allocateMjpegServerPort').resolves();
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.performSessionExecution({})),
        /deleted/,
      );
      sinon.assert.notCalled(allocateMjpegServerPort);
      sinon.assert.notCalled(driver.initUiAutomator2Server as sinon.SinonStub);
      sinon.assert.notCalled(driver.initAUT as sinon.SinonStub);
    });

    it('does not touch the app if the session was deleted during the MJPEG port reservation', async function () {
      const startup = new AbortController();
      sinon.stub(driver, 'allocateSystemPort').resolves();
      sinon.stub(driver, 'allocateMjpegServerPort').callsFake(async () => startup.abort(new Error('deleted')));
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.performSessionExecution({})),
        /deleted/,
      );
      sinon.assert.notCalled(driver.initUiAutomator2Server as sinon.SinonStub);
      sinon.assert.notCalled(driver.initAUT as sinon.SinonStub);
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

    it('does not go on if the session is deleted while the device is being unlocked', async function () {
      const startup = new AbortController();
      driver.opts.autoLaunch = true;
      driver.opts.appPackage = 'com.example';
      driver.opts.orientation = 'LANDSCAPE';
      unlock.callsFake(async () => startup.abort(new Error('deleted')));

      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.performSessionPostExecSetup()),
        /deleted/,
      );

      sinon.assert.notCalled(ensureAppStarts);
      sinon.assert.notCalled(setOrientation);
    });

    it('does not set the orientation if the session is deleted while the app is starting', async function () {
      const startup = new AbortController();
      driver.opts.autoLaunch = true;
      driver.opts.appPackage = 'com.example';
      driver.opts.orientation = 'LANDSCAPE';
      ensureAppStarts.callsFake(async () => startup.abort(new Error('deleted')));

      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.performSessionPostExecSetup()),
        /deleted/,
      );

      sinon.assert.notCalled(setOrientation);
    });

    it('does not look for the webview if the session is deleted while the orientation is being set', async function () {
      const startup = new AbortController();
      driver.opts.orientation = 'LANDSCAPE';
      driver.opts.autoWebview = true;
      const defaultWebviewName = sinon.stub(driver, 'defaultWebviewName').returns('WEBVIEW_com.example');
      setOrientation.callsFake(async () => startup.abort(new Error('deleted')));

      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.performSessionPostExecSetup()),
        /deleted/,
      );

      sinon.assert.notCalled(defaultWebviewName);
    });

    it('does not retry to enter the webview after the session is deleted', async function () {
      const startup = new AbortController();
      sinon.stub(driver, 'defaultWebviewName').returns('WEBVIEW_com.example');
      driver.opts.autoWebview = true;
      driver.opts.autoWebviewTimeout = 1000;
      setContext.callsFake(async () => {
        startup.abort(new Error('deleted'));
        throw new Error('no such context');
      });

      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.performSessionPostExecSetup()),
        /deleted/,
      );

      sinon.assert.calledOnce(setContext);
      sinon.assert.notCalled(notify);
    });

    it('announces the initial context only if it is the native one', async function () {
      await driver.performSessionPostExecSetup();
      sinon.assert.notCalled(notify);

      (driver.getCurrentContext as sinon.SinonStub).resolves(driver.defaultContextName());
      await driver.performSessionPostExecSetup();
      sinon.assert.calledOnce(notify);
    });
  });

  describe('initUiAutomator2Server', function () {
    beforeEach(function () {
      sinon.stub(UiAutomator2Server.prototype, 'installServerApk').resolves();
      driver.systemPort = 8201;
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
