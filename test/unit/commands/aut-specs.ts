import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, it} from 'node:test';

import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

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
});
