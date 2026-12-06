import path from 'node:path';

import type {AppiumLogger} from '@appium/types';
import type {ADB} from 'appium-adb';
import {fs, system} from 'appium/support.js';
import picomatch from 'picomatch';

import {SUPPORTED_APP_EXTENSIONS} from '../extensions.js';

const REMOTE_APP_PATTERN = /^https?:\/\//i;
const DIRECTORY_WILDCARD_PATTERN = /[*?]/;

function toScanInput(filePath: string): string {
  return path.sep === '\\' ? filePath.replaceAll('\\', '/') : filePath;
}

function getMatcherOptions(): picomatch.PicomatchOptions {
  return {
    dot: false,
    nocase: system.isWindows(),
  };
}

function hasSupportedAppExtension(fileName: string): boolean {
  const ext = path.extname(fileName).toLowerCase();
  return SUPPORTED_APP_EXTENSIONS.includes(ext);
}

async function readDirectoryEntries(dir: string, appPath: string, log?: AppiumLogger): Promise<string[]> {
  try {
    return await fs.readdir(dir);
  } catch (err) {
    log?.debug(
      `Cannot read directory '${dir}' for wildcard pattern '${appPath}': ${err instanceof Error ? err.message : String(err)}`,
    );
    throw new Error(`No app file matched wildcard pattern '${appPath}'`, {cause: err});
  }
}

async function isRegularFile(filePath: string, log?: AppiumLogger): Promise<boolean> {
  try {
    return (await fs.stat(filePath)).isFile();
  } catch (err) {
    log?.debug(`Cannot stat '${filePath}': ${err instanceof Error ? err.message : String(err)}`);
    return false;
  }
}

async function findMatchingAppFiles(
  dir: string,
  filePattern: string,
  appPath: string,
  matcherOptions: picomatch.PicomatchOptions,
  log?: AppiumLogger,
): Promise<string[]> {
  const isMatch = picomatch(filePattern, matcherOptions);
  const entries = await readDirectoryEntries(dir, appPath, log);
  const matches: string[] = [];

  for (const entry of entries) {
    if (!hasSupportedAppExtension(entry) || !isMatch(entry)) {
      continue;
    }
    const fullPath = path.join(dir, entry);
    if (await isRegularFile(fullPath, log)) {
      matches.push(fullPath);
    }
  }

  return matches.sort();
}

/**
 * Resolves a local app path whose filename contains glob wildcard characters
 * (e.g. `/path/to/*.apk`) to a matching supported app file path (`.apk`/`.apks`).
 * When multiple supported files match, matches are sorted in lexicographical order,
 * a warning is logged, and the first match is returned. Remote URLs, existing
 * literal paths on disk, and non-glob paths are returned unchanged.
 *
 * @param appPath - App capability value (local path, wildcard pattern, or remote URL)
 * @param log - Optional logger used for multi-match warnings and filesystem debug logs
 * @returns Resolved app path
 */
export async function resolveAppPath(appPath: string, log?: AppiumLogger): Promise<string> {
  if (REMOTE_APP_PATTERN.test(appPath) || (await fs.exists(appPath))) {
    return appPath;
  }

  const matcherOptions = getMatcherOptions();
  const dir = path.dirname(appPath);
  const filePattern = path.basename(appPath);

  const dirScan = picomatch.scan(toScanInput(dir), matcherOptions);
  if (dirScan.isGlob && DIRECTORY_WILDCARD_PATTERN.test(dirScan.glob) && !(await fs.exists(dir))) {
    throw new Error(`Wildcard patterns are only supported in the filename, not in directory segments: '${appPath}'`);
  }

  if (!picomatch.scan(filePattern, matcherOptions).isGlob) {
    return appPath;
  }

  const matches = await findMatchingAppFiles(dir, filePattern, appPath, matcherOptions, log);
  if (matches.length === 0) {
    throw new Error(`No app file matched wildcard pattern '${appPath}'`);
  }
  if (matches.length > 1) {
    log?.warn(
      `Multiple app files (${matches.length}) matched wildcard pattern '${appPath}': ` +
        `${matches.join(', ')}. Selecting '${matches[0]}'`,
    );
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
