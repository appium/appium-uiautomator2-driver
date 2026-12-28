import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, it} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';
import {runSessionStartup} from '../../../lib/session-claim/session-startup.js';

describe('commands/aut', function () {
  const sandbox = sinon.createSandbox();
  let tmpDir: string;

  beforeEach(async function () {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'uia2-aut-wildcard-'));
  });

  afterEach(async function () {
    sandbox.restore();
    await fs.rm(tmpDir, {recursive: true, force: true});
  });

  describe('prepareSessionApp', function () {
    it('keeps wildcard characters literal when app_path_wildcards feature is disabled', async function () {
      await fs.writeFile(path.join(tmpDir, 'release-1.apk'), 'apk');
      const pattern = path.join(tmpDir, '*.apk');

      const driver = new AndroidUiautomator2Driver({} as any, false);
      driver.opts.app = pattern;
      driver.helpers = {...driver.helpers};
      const configureAppStub = sandbox.stub(driver.helpers, 'configureApp').resolves(pattern);
      sandbox.stub(driver, 'checkAppPresent').resolves();

      await driver.prepareSessionApp();

      sinon.assert.calledOnceWithExactly(configureAppStub, pattern, ['.apk', '.apks']);
      assert.strictEqual(driver.opts.app, pattern);
    });

    it('expands wildcard app path when app_path_wildcards feature is enabled', async function () {
      const apkPath = path.join(tmpDir, 'release-1.apk');
      await fs.writeFile(apkPath, 'apk');
      const pattern = path.join(tmpDir, '*.apk');

      const driver = new AndroidUiautomator2Driver({} as any, false);
      driver.opts.app = pattern;
      driver.helpers = {...driver.helpers};
      sandbox.stub(driver, 'isFeatureEnabled').withArgs('app_path_wildcards').returns(true);
      const configureAppStub = sandbox.stub(driver.helpers, 'configureApp').resolves(apkPath);
      sandbox.stub(driver, 'checkAppPresent').resolves();

      await driver.prepareSessionApp();

      sinon.assert.calledOnceWithExactly(configureAppStub, apkPath, ['.apk', '.apks']);
      assert.strictEqual(driver.opts.app, apkPath);
    });
  });

  describe('initAUT otherApps', function () {
    it('keeps wildcard characters literal in otherApps when app_path_wildcards feature is disabled', async function () {
      await fs.writeFile(path.join(tmpDir, 'helper-1.apk'), 'apk');
      const pattern = path.join(tmpDir, 'helper-*.apk');

      const driver = new AndroidUiautomator2Driver({} as any, false);
      driver.opts.otherApps = JSON.stringify([pattern]);
      driver.helpers = {...driver.helpers};
      const configureAppStub = sandbox.stub(driver.helpers, 'configureApp').resolves(pattern);
      const installOtherApksStub = sandbox.stub(driver, 'installOtherApks').resolves();

      await driver.initAUT();

      sinon.assert.calledOnceWithExactly(configureAppStub, pattern, ['.apk', '.apks']);
      sinon.assert.calledOnceWithExactly(installOtherApksStub, [pattern]);
    });

    it('expands wildcard entries in otherApps when app_path_wildcards feature is enabled', async function () {
      const apkPath = path.join(tmpDir, 'helper-1.apk');
      await fs.writeFile(apkPath, 'apk');
      const pattern = path.join(tmpDir, 'helper-*.apk');

      const driver = new AndroidUiautomator2Driver({} as any, false);
      driver.opts.otherApps = JSON.stringify([pattern]);
      driver.helpers = {...driver.helpers};
      sandbox.stub(driver, 'isFeatureEnabled').withArgs('app_path_wildcards').returns(true);
      const configureAppStub = sandbox.stub(driver.helpers, 'configureApp').resolves(apkPath);
      const installOtherApksStub = sandbox.stub(driver, 'installOtherApks').resolves();

      await driver.initAUT();

      sinon.assert.calledOnceWithExactly(configureAppStub, apkPath, ['.apk', '.apks']);
      sinon.assert.calledOnceWithExactly(installOtherApksStub, [apkPath]);
    });

    it('rejects non-string entries in otherApps with a validation error instead of ERR_INVALID_ARG_TYPE', async function () {
      const driver = new AndroidUiautomator2Driver({} as any, false);
      driver.opts.otherApps = '[123]';
      driver.helpers = {...driver.helpers};
      sandbox.stub(driver, 'isFeatureEnabled').withArgs('app_path_wildcards').returns(true);
      const configureAppStub = sandbox.stub(driver.helpers, 'configureApp');

      await assert.rejects(
        () => driver.initAUT(),
        (err: Error & {code?: string}) => {
          assert.notStrictEqual(err.code, 'ERR_INVALID_ARG_TYPE');
          assert.match(err.message, /App path must be a string/);
          return true;
        },
      );
      sinon.assert.notCalled(configureAppStub);
    });
  });

  describe('initAUT when the session is deleted', function () {
    const deleted = new Error('deleted');
    let driver: AndroidUiautomator2Driver;
    let adb: Record<'checkApkCert' | 'uninstallApk', sinon.SinonStub>;
    let installAUT: sinon.SinonStub;
    let resetAUT: sinon.SinonStub;
    let installOtherApks: sinon.SinonStub;
    let uninstallOtherPackages: sinon.SinonStub;
    let startup: AbortController;
    let abort: () => Promise<void>;

    beforeEach(function () {
      driver = new AndroidUiautomator2Driver({} as any, false);
      startup = new AbortController();
      abort = async () => startup.abort(deleted);
      adb = {checkApkCert: sandbox.stub().resolves(true), uninstallApk: sandbox.stub().resolves()};
      driver.adb = adb as any;
      driver.opts.app = '/path/to/aut.apk';
      driver.opts.appPackage = 'com.example';
      driver.helpers = {...driver.helpers};
      sandbox.stub(driver.helpers, 'configureApp').resolves('/path/to/other.apk');
      installAUT = sandbox.stub(driver, 'installAUT').resolves();
      resetAUT = sandbox.stub(driver, 'resetAUT').resolves();
      installOtherApks = sandbox.stub(driver, 'installOtherApks').resolves();
      uninstallOtherPackages = sandbox.stub(driver, 'uninstallOtherPackages').resolves();
    });

    it('does not install the other apps after their packages were uninstalled', async function () {
      driver.opts.uninstallOtherPackages = 'com.other';
      driver.opts.otherApps = '/path/to/other.apk';
      uninstallOtherPackages.callsFake(abort);
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.initAUT()),
        deleted,
      );
      sinon.assert.notCalled(installOtherApks);
    });

    it('does not touch the device after the other apps were downloaded', async function () {
      driver.opts.otherApps = '/path/to/other.apk';
      (driver.helpers.configureApp as sinon.SinonStub).callsFake(async () => {
        await abort();
        return '/path/to/other.apk';
      });
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.initAUT()),
        deleted,
      );
      sinon.assert.notCalled(installOtherApks);
      sinon.assert.notCalled(adb.uninstallApk);
      sinon.assert.notCalled(installAUT);
    });

    it('does not uninstall the app after the other apps were installed', async function () {
      driver.opts.otherApps = '/path/to/other.apk';
      installOtherApks.callsFake(abort);
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.initAUT()),
        deleted,
      );
      sinon.assert.notCalled(adb.uninstallApk);
      sinon.assert.notCalled(installAUT);
    });

    it('does not install the app after it was uninstalled', async function () {
      adb.uninstallApk.callsFake(abort);
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.initAUT()),
        deleted,
      );
      sinon.assert.notCalled(installAUT);
    });

    it('does not reset the app after the other packages were uninstalled', async function () {
      driver.opts.app = undefined;
      driver.opts.fastReset = true;
      driver.opts.uninstallOtherPackages = 'com.other';
      uninstallOtherPackages.callsFake(abort);
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.initAUT()),
        deleted,
      );
      sinon.assert.notCalled(resetAUT);
    });
  });

  describe('initAUT app signing', function () {
    const appPackage = 'io.appium.signing.test';
    let appPath: string;
    let driver: AndroidUiautomator2Driver;
    let adb: Record<'checkApkCert' | 'sign' | 'uninstallApk' | 'isAppInstalled', sinon.SinonStub>;
    let installAUTStub: sinon.SinonStub;

    beforeEach(async function () {
      appPath = path.join(tmpDir, 'aut.apk');
      await fs.writeFile(appPath, 'apk');
      driver = new AndroidUiautomator2Driver({} as any, false);
      driver.opts.app = appPath;
      driver.opts.appPackage = appPackage;
      adb = {
        checkApkCert: sandbox.stub().resolves(false),
        sign: sandbox.stub().resolves(),
        uninstallApk: sandbox.stub().resolves(),
        isAppInstalled: sandbox.stub().resolves(true),
      };
      driver.adb = adb as any;
      installAUTStub = sandbox.stub(driver, 'installAUT').resolves();
    });

    it('signs an app without a valid certificate before reinstalling it', async function () {
      await driver.initAUT();

      sinon.assert.calledOnceWithExactly(adb.checkApkCert, appPath, {requireDefaultCert: false});
      sinon.assert.calledOnceWithExactly(adb.sign, appPath);
      sinon.assert.calledOnceWithExactly(adb.uninstallApk, appPackage);
      sinon.assert.callOrder(adb.checkApkCert, adb.sign, adb.uninstallApk, installAUTStub);
    });

    it('does not re-sign an app that is already signed', async function () {
      adb.checkApkCert.resolves(true);

      await driver.initAUT();

      sinon.assert.calledOnce(adb.checkApkCert);
      sinon.assert.notCalled(adb.sign);
      sinon.assert.calledOnce(installAUTStub);
    });

    it('skips the certificate check entirely when noSign is set', async function () {
      driver.opts.noSign = true;

      await driver.initAUT();

      sinon.assert.notCalled(adb.checkApkCert);
      sinon.assert.notCalled(adb.sign);
      sinon.assert.calledOnce(installAUTStub);
    });

    it('fails before uninstalling when an unsigned app is not writeable', async function () {
      driver.opts.app = path.join(tmpDir, 'missing.apk');

      await assert.rejects(() => driver.initAUT(), /is not writeable/);

      sinon.assert.notCalled(adb.sign);
      sinon.assert.notCalled(adb.uninstallApk);
      sinon.assert.notCalled(installAUTStub);
    });
  });

  describe('initAUT reset modes', function () {
    let driver: AndroidUiautomator2Driver;
    let adb: Record<'isAppInstalled' | 'uninstallApk', sinon.SinonStub>;
    let installAUTStub: sinon.SinonStub;
    let resetAUTStub: sinon.SinonStub;

    beforeEach(function () {
      driver = new AndroidUiautomator2Driver({} as any, false);
      adb = {isAppInstalled: sandbox.stub().resolves(true), uninstallApk: sandbox.stub().resolves()};
      driver.adb = adb as any;
      installAUTStub = sandbox.stub(driver, 'installAUT').resolves();
      resetAUTStub = sandbox.stub(driver, 'resetAUT').resolves();
    });

    it('keeps the installed app when noReset is set', async function () {
      Object.assign(driver.opts, {app: '/a.apk', appPackage: 'a.b', noReset: true});
      await driver.initAUT();
      sinon.assert.notCalled(installAUTStub);
      sinon.assert.notCalled(adb.uninstallApk);
    });

    it('installs the app with noReset if it is not installed yet', async function () {
      adb.isAppInstalled.resolves(false);
      Object.assign(driver.opts, {app: '/a.apk', appPackage: 'a.b', noReset: true, noSign: true});
      await driver.initAUT();
      sinon.assert.calledOnce(installAUTStub);
    });

    it('does not uninstall the old app if skipUninstall is set', async function () {
      Object.assign(driver.opts, {app: '/a.apk', appPackage: 'a.b', noSign: true, skipUninstall: true});
      await driver.initAUT();
      sinon.assert.notCalled(adb.uninstallApk);
      sinon.assert.calledOnce(installAUTStub);
    });

    it('requires an app for fullReset', async function () {
      Object.assign(driver.opts, {appPackage: 'a.b', fullReset: true});
      await assert.rejects(() => driver.initAUT(), /Full reset requires an app capability/);
    });

    it('resets the installed app for fastReset without an app', async function () {
      Object.assign(driver.opts, {appPackage: 'a.b', fastReset: true});
      await driver.initAUT();
      sinon.assert.calledOnce(resetAUTStub);
      sinon.assert.notCalled(installAUTStub);
    });

    it('does not reset anything for fastReset without a package', async function () {
      Object.assign(driver.opts, {fastReset: true});
      await driver.initAUT();
      sinon.assert.notCalled(resetAUTStub);
    });

    it('uninstalls the other packages but never the Appium helpers', async function () {
      const uninstall = sandbox.stub(driver, 'uninstallOtherPackages').resolves();
      driver.opts.uninstallOtherPackages = JSON.stringify(['x.y', 'z.w']);
      await driver.initAUT();
      const [packages, exclusions = []] = uninstall.firstCall.args;
      assert.deepEqual(packages, ['x.y', 'z.w']);
      assert.ok(exclusions.includes('io.appium.settings'));
      assert.ok(exclusions.includes('io.appium.uiautomator2.server'));
      assert.ok(exclusions.includes('io.appium.uiautomator2.server.test'));
    });
  });

  describe('checkAppPresent', function () {
    it('fails if the app file does not exist', async function () {
      const driver = new AndroidUiautomator2Driver({} as any, false);
      driver.opts.app = path.join(tmpDir, 'missing.apk');
      await assert.rejects(() => driver.checkAppPresent(), /Could not find app apk/);
    });

    it('fails if no app is set', async function () {
      await assert.rejects(() => new AndroidUiautomator2Driver({} as any, false).checkAppPresent(), /Could not find/);
    });

    it('accepts an existing file', async function () {
      const apk = path.join(tmpDir, 'a.apk');
      await fs.writeFile(apk, 'apk');
      const driver = new AndroidUiautomator2Driver({} as any, false);
      driver.opts.app = apk;
      await driver.checkAppPresent();
    });
  });

  describe('ensureAppStarts', function () {
    let driver: AndroidUiautomator2Driver;
    let adb: Record<'startApp' | 'processExists', sinon.SinonStub>;

    beforeEach(function () {
      driver = new AndroidUiautomator2Driver({} as any, false);
      adb = {startApp: sandbox.stub().resolves(), processExists: sandbox.stub().resolves(false)};
      driver.adb = adb as any;
      driver.opts.appPackage = 'a.b';
    });

    it('requires the app package', async function () {
      driver.opts.appPackage = undefined;
      await assert.rejects(() => driver.ensureAppStarts(), /appPackage capability is required/);
    });

    it('starts the app with the default launcher intent', async function () {
      driver.opts.appActivity = '.Main';
      await driver.ensureAppStarts();
      const opts = adb.startApp.firstCall.args[0];
      assert.equal(opts.pkg, 'a.b');
      assert.equal(opts.activity, '.Main');
      assert.equal(opts.action, 'android.intent.action.MAIN');
      assert.equal(opts.category, 'android.intent.category.LAUNCHER');
      assert.equal(opts.flags, '0x10200000');
      assert.equal(opts.stopApp, true);
      assert.equal(opts.retry, true);
    });

    it('passes on the intent and wait capabilities', async function () {
      Object.assign(driver.opts, {
        intentAction: 'act',
        intentCategory: 'cat',
        intentFlags: '0x1',
        appWaitPackage: 'w.p',
        appWaitActivity: '.W',
        appWaitDuration: 5,
        optionalIntentArguments: '-e k v',
        userProfile: 10,
      });
      await driver.ensureAppStarts();
      const opts = adb.startApp.firstCall.args[0];
      assert.deepEqual(
        [opts.action, opts.category, opts.flags, opts.waitPkg, opts.waitActivity, opts.waitDuration, opts.user],
        ['act', 'cat', '0x1', 'w.p', '.W', 5, 10],
      );
      assert.equal(opts.optionalIntentArguments, '-e k v');
    });

    it('does not restart a running app with noReset', async function () {
      adb.processExists.resolves(true);
      driver.opts.noReset = true;
      await driver.ensureAppStarts();
      sinon.assert.notCalled(adb.startApp);
    });

    it('does not start the app if the session is deleted while the app process is being checked', async function () {
      const startup = new AbortController();
      driver.opts.noReset = true;
      adb.processExists.callsFake(async () => {
        startup.abort(new Error('deleted'));
        return false;
      });
      await assert.rejects(
        runSessionStartup(startup.signal, () => driver.ensureAppStarts()),
        /deleted/,
      );
      sinon.assert.notCalled(adb.startApp);
    });

    it('restarts a running app with noReset if forceAppLaunch is set', async function () {
      adb.processExists.resolves(true);
      Object.assign(driver.opts, {noReset: true, forceAppLaunch: true});
      await driver.ensureAppStarts();
      assert.equal(adb.startApp.firstCall.args[0].stopApp, true);
    });

    it('does not stop the app if dontStopAppOnReset is set', async function () {
      driver.opts.dontStopAppOnReset = true;
      await driver.ensureAppStarts();
      assert.equal(adb.startApp.firstCall.args[0].stopApp, false);
    });
  });
});
