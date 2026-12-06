import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, it} from 'node:test';

import {fs as appiumFs} from 'appium/support.js';
import sinon from 'sinon';

import {resolveAppPath} from '../../../lib/utils/app.js';

describe('utils/app', function () {
  describe('resolveAppPath', function () {
    const sandbox = sinon.createSandbox();
    let tmpDir: string;

    beforeEach(async function () {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'uia2-app-wildcard-'));
    });

    afterEach(async function () {
      sandbox.restore();
      await fs.rm(tmpDir, {recursive: true, force: true});
    });

    it('returns non-wildcard paths unchanged', async function () {
      const literalPath = path.join(tmpDir, 'my-app.apk');
      assert.strictEqual(await resolveAppPath(literalPath), literalPath);
    });

    it('returns http/https URLs unchanged even if they contain wildcard characters', async function () {
      const url = 'https://example.com/builds/*.apk';
      assert.strictEqual(await resolveAppPath(url), url);
    });

    it('resolves a single matching *.apk file in the target directory', async function () {
      const apkPath = path.join(tmpDir, 'app-release-20261202-abc123.apk');
      await fs.writeFile(apkPath, 'fake-apk');
      await fs.writeFile(path.join(tmpDir, 'notes.txt'), 'ignore me');

      const resolved = await resolveAppPath(path.join(tmpDir, '*.apk'));
      assert.strictEqual(resolved, apkPath);
    });

    it('resolves prefixed wildcard patterns like app-*.apks', async function () {
      const apksPath = path.join(tmpDir, 'app-build42.apks');
      await fs.writeFile(apksPath, 'fake-apks');
      await fs.writeFile(path.join(tmpDir, 'other-build42.apks'), 'other');

      const resolved = await resolveAppPath(path.join(tmpDir, 'app-*.apks'));
      assert.strictEqual(resolved, apksPath);
    });

    it('resolves character-class glob patterns like app-[0-9].apk', async function () {
      const apkPath = path.join(tmpDir, 'app-7.apk');
      await fs.writeFile(apkPath, 'fake-apk');
      await fs.writeFile(path.join(tmpDir, 'app-a.apk'), 'other');

      const resolved = await resolveAppPath(path.join(tmpDir, 'app-[0-9].apk'));
      assert.strictEqual(resolved, apkPath);
    });

    it('ignores dotfiles unless the pattern starts with a dot', async function () {
      await fs.writeFile(path.join(tmpDir, '.hidden.apk'), 'hidden');
      const apkPath = path.join(tmpDir, 'visible.apk');
      await fs.writeFile(apkPath, 'visible');

      const resolved = await resolveAppPath(path.join(tmpDir, '*.apk'));
      assert.strictEqual(resolved, apkPath);
    });

    it('throws when no file matches the wildcard pattern', async function () {
      await assert.rejects(() => resolveAppPath(path.join(tmpDir, '*.apk')), /No app file matched wildcard pattern/);
    });

    it('rejects wildcards in directory segments with a clear message', async function () {
      for (const pattern of [
        path.join(tmpDir, '*', 'app.apk'),
        path.join(tmpDir, 'builds*', 'app.apk'),
        path.join(tmpDir, 'builds?', 'app.apk'),
        '/ci/builds*/app.apk',
      ]) {
        await assert.rejects(
          () => resolveAppPath(pattern),
          /Wildcard patterns are only supported in the filename, not in directory segments/,
        );
      }
    });

    it('returns non-existent paths with (), [], or {} in directory segments unchanged', async function () {
      for (const nonExistentPath of [
        '/ci/builds (2)/app.apk',
        path.join(tmpDir, 'builds (2)', 'app.apk'),
        path.join(tmpDir, 'builds [2]', 'app.apk'),
        path.join(tmpDir, 'builds {1,2}', 'app.apk'),
      ]) {
        assert.strictEqual(await resolveAppPath(nonExistentPath), nonExistentPath);
      }
    });

    it('maps ENOTDIR and EACCES readdir failures to the generic no-match error and logs details at debug level', async function () {
      const regularFile = path.join(tmpDir, 'not-a-directory');
      await fs.writeFile(regularFile, 'plain-file');
      const filePattern = path.join(regularFile, '*.apk');
      const debugSpy = sinon.spy();

      await assert.rejects(
        () => resolveAppPath(filePattern, {debug: debugSpy} as any),
        (err: Error) => {
          assert.strictEqual(err.message, `No app file matched wildcard pattern '${filePattern}'`);
          assert.ok(!err.message.includes('ENOTDIR'));
          assert.ok(!err.message.includes('scandir'));
          return true;
        },
      );
      assert.strictEqual(debugSpy.calledOnce, true);

      for (const {code, message} of [
        {code: 'ENOTDIR', message: "ENOTDIR: not a directory, scandir '/secret/file'"},
        {code: 'EACCES', message: "EACCES: permission denied, scandir '/restricted/dir'"},
      ]) {
        sandbox.restore();
        const fsErr = Object.assign(new Error(message), {code});
        sandbox.stub(appiumFs, 'readdir').rejects(fsErr);
        const pattern = path.join(tmpDir, '*.apk');
        const stubDebugSpy = sinon.spy();

        await assert.rejects(
          () => resolveAppPath(pattern, {debug: stubDebugSpy} as any),
          (err: Error) => {
            assert.strictEqual(err.message, `No app file matched wildcard pattern '${pattern}'`);
            assert.ok(!err.message.includes(code));
            assert.ok(!err.message.includes('scandir'));
            assert.ok(!err.message.includes('/secret/file'));
            assert.ok(!err.message.includes('/restricted/dir'));
            assert.strictEqual(err.cause, fsErr);
            return true;
          },
        );
        assert.strictEqual(stubDebugSpy.calledOnce, true);
        assert.ok(String(stubDebugSpy.firstCall.args[0]).includes(message));
      }
    });

    it('warns and deterministically selects the first lexicographical match when multiple files match', async function () {
      const apk2 = path.join(tmpDir, 'build-2.apk');
      const apk1 = path.join(tmpDir, 'build-1.apk');
      await fs.writeFile(apk2, 'apk2');
      await fs.writeFile(apk1, 'apk1');

      const warnSpy = sinon.spy();
      const pattern = path.join(tmpDir, '*.apk');
      const resolved = await resolveAppPath(pattern, {warn: warnSpy} as any);

      assert.strictEqual(resolved, apk1);
      assert.strictEqual(warnSpy.calledOnce, true);
      const loggedMessage = String(warnSpy.firstCall.args[0]);
      assert.ok(loggedMessage.includes(pattern));
      assert.ok(loggedMessage.includes(apk1));
      assert.ok(loggedMessage.includes(apk2));
    });

    it('ignores non-app files when matching wildcards and returns generic no-match error if only non-app files match', async function () {
      await fs.writeFile(path.join(tmpDir, 'id_ed25519'), 'secret-key');
      await fs.writeFile(path.join(tmpDir, 'notes.txt'), 'plain text');

      const pattern = path.join(tmpDir, 'i*');
      await assert.rejects(
        () => resolveAppPath(pattern),
        (err: Error) => {
          assert.match(err.message, /No app file matched wildcard pattern/);
          assert.ok(!err.message.includes('id_ed25519'));
          return true;
        },
      );

      const apkPath = path.join(tmpDir, 'install.apk');
      await fs.writeFile(apkPath, 'apk');
      const warnSpy = sinon.spy();
      const resolved = await resolveAppPath(pattern, {warn: warnSpy} as any);
      assert.strictEqual(resolved, apkPath);
      assert.strictEqual(warnSpy.called, false);
    });

    it('matches supported extensions (.apk/.apks) case-insensitively', async function () {
      const upperApk = path.join(tmpDir, 'release-1.APK');
      const mixedApks = path.join(tmpDir, 'bundle-1.Apks');
      await fs.writeFile(upperApk, 'apk');
      await fs.writeFile(mixedApks, 'apks');

      assert.strictEqual(await resolveAppPath(path.join(tmpDir, 'release-*')), upperApk);
      assert.strictEqual(await resolveAppPath(path.join(tmpDir, 'bundle-*')), mixedApks);
    });

    it('ignores directories matching the wildcard pattern', async function () {
      await fs.mkdir(path.join(tmpDir, 'dir.apk'));
      const apkPath = path.join(tmpDir, 'real.apk');
      await fs.writeFile(apkPath, 'apk');

      const resolved = await resolveAppPath(path.join(tmpDir, '*.apk'));
      assert.strictEqual(resolved, apkPath);
    });

    it('matches symlinked .apk files and skips dangling symlinks', async function (t) {
      const targetDir = await fs.mkdtemp(path.join(os.tmpdir(), 'uia2-app-symlink-target-'));
      try {
        const targetApk = path.join(targetDir, 'build-123.apk');
        await fs.writeFile(targetApk, 'apk');
        const symlinkPath = path.join(tmpDir, 'latest.apk');
        const danglingPath = path.join(tmpDir, 'broken.apk');
        try {
          await fs.symlink(targetApk, symlinkPath);
          await fs.symlink(path.join(targetDir, 'missing.apk'), danglingPath);
        } catch (err) {
          if (['EPERM', 'EACCES'].includes((err as NodeJS.ErrnoException).code ?? '')) {
            t.skip('Symlink creation requires elevated privileges on this OS');
            return;
          }
          throw err;
        }

        const resolved = await resolveAppPath(path.join(tmpDir, '*.apk'));
        assert.strictEqual(resolved, symlinkPath);
      } finally {
        await fs.rm(targetDir, {recursive: true, force: true});
      }
    });

    it('returns existing literal files unchanged when filename contains () or []', async function () {
      const bracketFile = path.join(tmpDir, 'app[1].apk');
      await fs.writeFile(bracketFile, 'literal-bracket');
      await fs.writeFile(path.join(tmpDir, 'app1.apk'), 'sibling');

      const parenFile = path.join(tmpDir, 'app (1).apk');
      await fs.writeFile(parenFile, 'literal-paren');
      await fs.writeFile(path.join(tmpDir, 'app 1.apk'), 'sibling');

      assert.strictEqual(await resolveAppPath(bracketFile), bracketFile);
      assert.strictEqual(await resolveAppPath(parenFile), parenFile);
    });

    it('returns existing literal files unchanged when parent directory contains () or []', async function () {
      const parenDir = path.join(tmpDir, 'builds (1)');
      const bracketDir = path.join(tmpDir, 'builds [1]');
      await fs.mkdir(parenDir);
      await fs.mkdir(bracketDir);

      const parenApp = path.join(parenDir, 'app.apk');
      const bracketApp = path.join(bracketDir, 'app.apk');
      await fs.writeFile(parenApp, 'apk');
      await fs.writeFile(bracketApp, 'apk');

      assert.strictEqual(await resolveAppPath(parenApp), parenApp);
      assert.strictEqual(await resolveAppPath(bracketApp), bracketApp);
    });

    it('resolves filename wildcards inside existing parent directories containing () or []', async function () {
      const parenDir = path.join(tmpDir, 'builds (1)');
      const bracketDir = path.join(tmpDir, 'builds [1]');
      await fs.mkdir(parenDir);
      await fs.mkdir(bracketDir);

      const parenApp = path.join(parenDir, 'app-1.apk');
      const bracketApp = path.join(bracketDir, 'app-2.apk');
      await fs.writeFile(parenApp, 'apk');
      await fs.writeFile(bracketApp, 'apk');

      assert.strictEqual(await resolveAppPath(path.join(parenDir, '*.apk')), parenApp);
      assert.strictEqual(await resolveAppPath(path.join(bracketDir, 'app-*.apk')), bracketApp);
    });

    it('throws when non-existent () or [] patterns match nothing and keeps escaped paths unexpanded', async function () {
      await fs.writeFile(path.join(tmpDir, 'a.apk'), 'apk');

      await assert.rejects(
        () => resolveAppPath(path.join(tmpDir, 'app[1].apk')),
        /No app file matched wildcard pattern/,
      );
      await assert.rejects(
        () => resolveAppPath(path.join(tmpDir, 'app (1).apk')),
        /No app file matched wildcard pattern/,
      );

      const escapedPath = path.join(tmpDir, String.raw`\[a\].apk`);
      assert.strictEqual(await resolveAppPath(escapedPath), escapedPath);
    });
  });
});
