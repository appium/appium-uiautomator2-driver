import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, it} from 'node:test';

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

    it('throws when no file matches the wildcard pattern', async function () {
      await assert.rejects(() => resolveAppPath(path.join(tmpDir, '*.apk')), /No app file matched wildcard pattern/);
    });

    it('throws when multiple files match the wildcard pattern', async function () {
      await fs.writeFile(path.join(tmpDir, 'app-1.apk'), 'apk1');
      await fs.writeFile(path.join(tmpDir, 'app-2.apk'), 'apk2');

      await assert.rejects(
        () => resolveAppPath(path.join(tmpDir, '*.apk')),
        /Multiple app files matched wildcard pattern/,
      );
    });

    it('ignores directories matching the wildcard pattern', async function () {
      await fs.mkdir(path.join(tmpDir, 'dir.apk'));
      const apkPath = path.join(tmpDir, 'real.apk');
      await fs.writeFile(apkPath, 'apk');

      const resolved = await resolveAppPath(path.join(tmpDir, '*.apk'));
      assert.strictEqual(resolved, apkPath);
    });
  });
});
