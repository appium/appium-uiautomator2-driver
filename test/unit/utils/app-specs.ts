import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, it} from 'node:test';

import {fs as appiumFs} from 'appium/support.js';
import sinon from 'sinon';

import {isWriteable, resolveAppPath, signApp} from '../../../lib/utils/app.js';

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

    it('skips dotfiles for *.apk and matches them for .*.apk', async function () {
      const hiddenPath = path.join(tmpDir, '.hidden.apk');
      await fs.writeFile(hiddenPath, 'hidden');
      const apkPath = path.join(tmpDir, 'visible.apk');
      await fs.writeFile(apkPath, 'visible');

      assert.strictEqual(await resolveAppPath(path.join(tmpDir, '*.apk')), apkPath);
      assert.strictEqual(await resolveAppPath(path.join(tmpDir, '.*.apk')), hiddenPath);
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
      assert.ok(loggedMessage.includes('Multiple entry names (2)'));
      assert.ok(loggedMessage.includes(pattern));
      assert.ok(loggedMessage.includes('build-1.apk'));
      assert.ok(loggedMessage.includes('build-2.apk'));
      assert.ok(loggedMessage.includes(`Selected file: '${apk1}'`));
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

    it('preserves literal parentheses in wildcard patterns and character classes', async function () {
      const parenApk = path.join(tmpDir, 'app-(debug)-1.apk');
      const plainApk = path.join(tmpDir, 'app-debug-1.apk');
      await fs.writeFile(parenApk, 'paren-apk');
      await fs.writeFile(plainApk, 'plain-apk');

      const warnSpy = sinon.spy();
      assert.strictEqual(
        await resolveAppPath(path.join(tmpDir, 'app-(debug)-*.apk'), {warn: warnSpy} as any),
        parenApk,
      );
      assert.strictEqual(warnSpy.called, false);
      assert.strictEqual(await resolveAppPath(path.join(tmpDir, 'app-{(debug),release}-*.apk')), parenApk);
      if (path.sep !== '\\') {
        assert.strictEqual(await resolveAppPath(path.join(tmpDir, String.raw`app-\(debug\)-*.apk`)), parenApk);
      }

      const bracketParenApk = path.join(tmpDir, 'char-(-1.apk');
      await fs.writeFile(bracketParenApk, 'bracket-paren');
      assert.strictEqual(await resolveAppPath(path.join(tmpDir, 'char-[()]-*.apk')), bracketParenApk);
    });

    it('preserves literal grouping and quotes across quote and bracket edge cases', async function () {
      const cases: Array<{
        pattern: string;
        files: string[];
        expected: string;
        usesDoubleQuote?: boolean;
      }> = [
        {
          pattern: 'app-"(debug)-*.apk',
          files: ['app-"(debug)-1.apk', 'app-"debug-1.apk'],
          expected: 'app-"(debug)-1.apk',
          usesDoubleQuote: true,
        },
        {
          pattern: 'app-[[:digit:][]-(debug)-*.apk',
          files: ['app-1-(debug)-1.apk', 'app-1-debug-1.apk'],
          expected: 'app-1-(debug)-1.apk',
        },
        {
          pattern: 'app-[]-(debug)-*.apk',
          files: ['app-[]-(debug)-1.apk', 'app-[]-debug-.apk'],
          expected: 'app-[]-(debug)-1.apk',
        },
        {
          pattern: 'app-"(debug)".apk',
          files: ['app-"debug.apk'],
          expected: 'app-"(debug)".apk',
          usesDoubleQuote: true,
        },
      ];

      for (const {pattern, files, expected, usesDoubleQuote} of cases) {
        const caseDir = await fs.mkdtemp(path.join(tmpDir, 'case-'));
        const warnSpy = sinon.spy();

        if (usesDoubleQuote && process.platform === 'win32') {
          const existingFiles = new Set(files.map((name) => path.join(caseDir, name)));
          sandbox.stub(appiumFs, 'exists').callsFake(async (target) => existingFiles.has(String(target)));
          sandbox.stub(appiumFs, 'readdir').resolves(files as any);
          sandbox.stub(appiumFs, 'stat').resolves({isFile: () => true} as any);
        } else {
          for (const fileName of files) {
            await fs.writeFile(path.join(caseDir, fileName), 'apk');
          }
        }

        try {
          const resolved = await resolveAppPath(path.join(caseDir, pattern), {warn: warnSpy} as any);
          assert.strictEqual(resolved, path.join(caseDir, expected), `case ${pattern}`);
          assert.strictEqual(warnSpy.called, false, `unexpected warning for ${pattern}`);
        } finally {
          sandbox.restore();
        }
      }
    });

    it('throws when non-existent [] patterns match nothing and keeps literal () or escaped paths unchanged', async function () {
      await fs.writeFile(path.join(tmpDir, 'a.apk'), 'apk');
      await fs.writeFile(path.join(tmpDir, 'app 1.apk'), 'sibling');

      await assert.rejects(
        () => resolveAppPath(path.join(tmpDir, 'app[1].apk')),
        /No app file matched wildcard pattern/,
      );

      const literalParenPath = path.join(tmpDir, 'app (1).apk');
      assert.strictEqual(await resolveAppPath(literalParenPath), literalParenPath);

      const escapedPath = path.join(tmpDir, String.raw`\[a\].apk`);
      assert.strictEqual(await resolveAppPath(escapedPath), escapedPath);
    });

    it('disables extglobs, pipe alternation, and leading negation to prevent catastrophic backtracking', async function () {
      await fs.writeFile(path.join(tmpDir, `${'a'.repeat(30)}.apks`), 'apks');
      await fs.writeFile(path.join(tmpDir, 'other.apk'), 'apk');
      await fs.writeFile(path.join(tmpDir, 'app).apk'), 'apk');

      const nestedExtglob = path.join(tmpDir, '*(a*(a*(a*(a*(a*(a)))))).apk');
      const startMs = Date.now();
      await assert.rejects(() => resolveAppPath(nestedExtglob), /No app file matched wildcard pattern/);
      assert.ok(Date.now() - startMs < 1000);

      const negatedLiteral = path.join(tmpDir, '!other.apk');
      assert.strictEqual(await resolveAppPath(negatedLiteral), negatedLiteral);

      const extglobPlus = path.join(tmpDir, '+(other|app).apk');
      assert.strictEqual(await resolveAppPath(extglobPlus), extglobPlus);

      const pipeWildcard = path.join(tmpDir, '*(other|app).apk');
      await assert.rejects(() => resolveAppPath(pipeWildcard), /No app file matched wildcard pattern/);
    });

    it('rejects overly long filename patterns before grouping normalization', async function () {
      const longPattern = path.join(tmpDir, `${'a'.repeat(510)}*.apk`);
      await assert.rejects(() => resolveAppPath(longPattern), /exceeds maximum length/);

      const overlongMalformed = path.join(tmpDir, `${'['.repeat(20_000)}.apk`);
      const startMs = Date.now();
      await assert.rejects(() => resolveAppPath(overlongMalformed), /exceeds maximum length/);
      assert.ok(Date.now() - startMs < 500);

      sandbox.stub(appiumFs, 'exists').resolves(true);
      assert.strictEqual(await resolveAppPath(overlongMalformed), overlongMalformed);
    });

    it('stops stating after the first sorted regular file and warns using matching entry names', async function () {
      const created: string[] = [];
      for (let i = 1; i <= 12; i++) {
        const file = path.join(tmpDir, `build-${String(i).padStart(2, '0')}.apk`);
        await fs.writeFile(file, `apk-${i}`);
        created.push(file);
      }

      const statSpy = sandbox.spy(appiumFs, 'stat');
      const warnSpy = sinon.spy();
      const pattern = path.join(tmpDir, 'build-*.apk');
      const resolved = await resolveAppPath(pattern, {warn: warnSpy} as any);

      assert.strictEqual(resolved, created[0]);
      assert.strictEqual(statSpy.callCount, 1);
      assert.strictEqual(warnSpy.calledOnce, true);
      const loggedMessage = String(warnSpy.firstCall.args[0]);
      assert.ok(loggedMessage.includes('Multiple entry names (12)'));
      assert.ok(loggedMessage.includes('build-01.apk'));
      assert.ok(loggedMessage.includes('build-05.apk'));
      assert.ok(loggedMessage.includes('+7 more'));
      assert.ok(!loggedMessage.includes('build-12.apk'));
      assert.ok(loggedMessage.includes(`Selected file: '${created[0]}'`));
    });

    it('describes remaining entries as entry names when a later matching entry is a directory', async function () {
      const firstFile = path.join(tmpDir, 'a.apk');
      await fs.writeFile(firstFile, 'apk');
      await fs.mkdir(path.join(tmpDir, 'z.apk'));

      const statSpy = sandbox.spy(appiumFs, 'stat');
      const warnSpy = sinon.spy();
      const resolved = await resolveAppPath(path.join(tmpDir, '*.apk'), {warn: warnSpy} as any);

      assert.strictEqual(resolved, firstFile);
      assert.strictEqual(statSpy.callCount, 1);
      assert.strictEqual(warnSpy.calledOnce, true);
      const loggedMessage = String(warnSpy.firstCall.args[0]);
      assert.ok(loggedMessage.includes('Multiple entry names (2)'));
      assert.ok(loggedMessage.includes('a.apk, z.apk'));
      assert.ok(loggedMessage.includes(`Selected file: '${firstFile}'`));
      assert.ok(!loggedMessage.includes('Multiple app files'));
    });

    it('counts all matching entry names when a matching directory sorts before the selected regular file', async function () {
      await fs.mkdir(path.join(tmpDir, 'a.apk'));
      const secondFile = path.join(tmpDir, 'b.apk');
      await fs.writeFile(secondFile, 'apk-b');
      await fs.writeFile(path.join(tmpDir, 'c.apk'), 'apk-c');

      const statSpy = sandbox.spy(appiumFs, 'stat');
      const warnSpy = sinon.spy();
      const resolved = await resolveAppPath(path.join(tmpDir, '*.apk'), {warn: warnSpy} as any);

      assert.strictEqual(resolved, secondFile);
      assert.strictEqual(statSpy.callCount, 2);
      assert.strictEqual(warnSpy.calledOnce, true);
      const loggedMessage = String(warnSpy.firstCall.args[0]);
      assert.ok(loggedMessage.includes('Multiple entry names (3)'));
      assert.ok(loggedMessage.includes('a.apk, b.apk, c.apk'));
      assert.ok(loggedMessage.includes(`Selected file: '${secondFile}'`));
    });
  });

  describe('isWriteable and signApp', function () {
    const sandbox = sinon.createSandbox();
    let tmpDir: string;
    let appPath: string;

    beforeEach(async function () {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'uia2-app-sign-'));
      appPath = path.join(tmpDir, 'writeable.apk');
      await fs.writeFile(appPath, 'apk');
    });

    afterEach(async function () {
      sandbox.restore();
      await fs.rm(tmpDir, {recursive: true, force: true});
    });

    it('reports an existing file as writeable', async function () {
      assert.strictEqual(await isWriteable(appPath), true);
    });

    it('reports a missing file as not writeable', async function () {
      assert.strictEqual(await isWriteable(path.join(tmpDir, 'missing.apk')), false);
    });

    it('reports a file as not writeable when the access check is denied', async function () {
      const accessStub = sandbox
        .stub(appiumFs, 'access')
        .rejects(Object.assign(new Error('permission denied'), {code: 'EACCES'}));

      assert.strictEqual(await isWriteable(appPath), false);
      sinon.assert.calledOnceWithExactly(accessStub, appPath, appiumFs.constants.W_OK);
    });

    it('signs a writeable app exactly once with its path', async function () {
      const adb = {sign: sandbox.stub().resolves()};

      await signApp(adb as any, appPath);

      sinon.assert.calledOnceWithExactly(adb.sign, appPath);
    });

    it('refuses to sign an app that is not writeable and names the file and its parent folder', async function () {
      const missingPath = path.join(tmpDir, 'nested', 'missing.apk');
      const adb = {sign: sandbox.stub().resolves()};

      await assert.rejects(
        () => signApp(adb as any, missingPath),
        (err: Error) => {
          assert.match(err.message, /is not writeable/);
          assert.ok(err.message.includes(`'${missingPath}'`));
          assert.ok(err.message.includes(`'${path.dirname(missingPath)}'`));
          return true;
        },
      );
      sinon.assert.notCalled(adb.sign);
    });
  });
});
