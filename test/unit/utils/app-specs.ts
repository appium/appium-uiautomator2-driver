import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, it} from 'node:test';

import sinon from 'sinon';

import {resolveAppPath} from '../../../lib/utils/app.js';

describe('utils/app', function () {
  describe('resolveAppPath', function () {
    let tmpDir: string;

    beforeEach(async function () {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'uia2-app-wildcard-'));
    });

    afterEach(async function () {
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
      const pattern = path.join(tmpDir, '*', 'app.apk');
      await assert.rejects(
        () => resolveAppPath(pattern),
        /Wildcard patterns are only supported in the filename, not in directory segments/,
      );
    });

    it('reports only count and pattern on multiple matches and logs paths server-side', async function () {
      const apk1 = path.join(tmpDir, 'secret-build-1.apk');
      const apk2 = path.join(tmpDir, 'secret-build-2.apk');
      await fs.writeFile(apk1, 'apk1');
      await fs.writeFile(apk2, 'apk2');

      const errorSpy = sinon.spy();
      const pattern = path.join(tmpDir, '*.apk');
      await assert.rejects(
        () => resolveAppPath(pattern, {error: errorSpy} as any),
        (err: Error) => {
          assert.match(err.message, /2 files matched .*exactly one is required/);
          assert.ok(err.message.includes(pattern));
          assert.ok(!err.message.includes('secret-build-1.apk'));
          assert.ok(!err.message.includes('secret-build-2.apk'));
          return true;
        },
      );
      assert.strictEqual(errorSpy.calledOnce, true);
      const loggedMessage = String(errorSpy.firstCall.args[0]);
      assert.ok(loggedMessage.includes(apk1));
      assert.ok(loggedMessage.includes(apk2));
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
  });
});
