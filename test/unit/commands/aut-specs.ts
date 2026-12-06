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
});
