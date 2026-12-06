import path from 'node:path';

import type {AppiumLogger} from '@appium/types';
import type {ADB} from 'appium-adb';
import {fs, system} from 'appium/support.js';
import picomatch from 'picomatch';

const REMOTE_APP_PATTERN = /^https?:\/\//i;

function toScanInput(filePath: string): string {
  return path.sep === '\\' ? filePath.replaceAll('\\', '/') : filePath;
}

/**
 * Resolves a local app path whose filename contains glob wildcard characters
 * (e.g. `/path/to/*.apk`) to a single matching file path. Remote URLs,
 * existing literal paths on disk, and non-glob paths are returned unchanged.
 *
 * @param appPath - App capability value (local path, wildcard pattern, or remote URL)
 * @param log - Optional logger used to record matched file paths server-side on ambiguity
 * @returns Resolved app path
 */
export async function resolveAppPath(appPath: string, log?: AppiumLogger): Promise<string> {
  if (REMOTE_APP_PATTERN.test(appPath)) {
    return appPath;
  }

  if (await fs.exists(appPath)) {
    return appPath;
  }

  const matcherOptions: picomatch.PicomatchOptions = {
    dot: false,
    nocase: system.isWindows(),
  };

  const dir = path.dirname(appPath);
  const filePattern = path.basename(appPath);

  if (picomatch.scan(toScanInput(dir), matcherOptions).isGlob && !(await fs.exists(dir))) {
    throw new Error(`Wildcard patterns are only supported in the filename, not in directory segments: '${appPath}'`);
  }

  if (!picomatch.scan(filePattern, matcherOptions).isGlob) {
    return appPath;
  }

  const isMatch = picomatch(filePattern, matcherOptions);

  let entries: string[];
  try {
    entries = await fs.readdir(dir);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`No app file matched wildcard pattern '${appPath}'`, {cause: err});
    }
    throw err;
  }

  const matches: string[] = [];
  for (const entry of entries) {
    if (!isMatch(entry)) {
      continue;
    }
    const fullPath = path.join(dir, entry);
    try {
      const stat = await fs.stat(fullPath);
      if (stat.isFile()) {
        matches.push(fullPath);
      }
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        continue;
      }
      throw err;
    }
  }
  matches.sort();

  if (matches.length === 0) {
    throw new Error(`No app file matched wildcard pattern '${appPath}'`);
  }
  if (matches.length > 1) {
    log?.error(`Multiple app files matched wildcard pattern '${appPath}': ${matches.join(', ')}`);
    throw new Error(`${matches.length} files matched '${appPath}'; exactly one is required`);
  }
  return matches[0];
}

/**
 * @param filePath - Path to check
 * @returns Whether the file is writeable by the current process
 */
export async function isWriteable(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath, fs.constants.W_OK);
    if (system.isWindows()) {
      // On operating systems, where access-control policies may
      // limit access to the file system, `fs.access` does not work
      // as expected. See https://groups.google.com/forum/#!topic/nodejs/qmZtIwDRSYo
      // for more details
      await fs.close(await fs.open(filePath, 'r+'));
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensures the app at `appPath` is writeable, then signs it with the given ADB instance.
 *
 * @param adb - ADB instance used to sign the APK
 * @param appPath - Path to the application package
 */
export async function signApp(adb: ADB, appPath: string): Promise<void> {
  if (!(await isWriteable(appPath))) {
    throw new Error(
      `The application at '${appPath}' is not writeable. ` +
        `Please grant write permissions to this file or to its parent folder '${path.dirname(appPath)}' ` +
        `for the Appium process, so it could sign the application`,
    );
  }
  await adb.sign(appPath);
}
