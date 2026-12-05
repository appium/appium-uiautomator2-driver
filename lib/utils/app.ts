import path from 'node:path';

import type {ADB} from 'appium-adb';
import {fs, system} from 'appium/support.js';

const REMOTE_APP_PATTERN = /^https?:\/\//i;
const WILDCARD_PATTERN = /[*?]/;

function wildcardToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  const regexBody = escaped.replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${regexBody}$`);
}

/**
 * Resolves a local app path that may contain wildcard characters (e.g. `/path/to/*.apk`)
 * to a single matching file path. Remote URLs and literal paths are returned unchanged.
 *
 * @param appPath - App capability value (local path, wildcard pattern, or remote URL)
 * @returns Resolved app path
 */
export async function resolveAppPath(appPath: string): Promise<string> {
  if (REMOTE_APP_PATTERN.test(appPath) || !WILDCARD_PATTERN.test(appPath)) {
    return appPath;
  }

  const dir = path.dirname(appPath);
  const filePattern = path.basename(appPath);
  const matcher = wildcardToRegExp(filePattern);

  let entries;
  try {
    entries = await fs.readdir(dir, {withFileTypes: true});
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`No app file matched wildcard pattern '${appPath}'`, {cause: err});
    }
    throw err;
  }

  const matches = entries
    .filter((entry) => entry.isFile() && matcher.test(entry.name))
    .map((entry) => path.join(dir, entry.name))
    .sort();

  if (matches.length === 0) {
    throw new Error(`No app file matched wildcard pattern '${appPath}'`);
  }
  if (matches.length > 1) {
    throw new Error(`Multiple app files matched wildcard pattern '${appPath}': ${matches.join(', ')}`);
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
