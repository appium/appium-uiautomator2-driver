import path from 'node:path';

import type {AppiumLogger} from '@appium/types';
import type {ADB} from 'appium-adb';
import {fs, system} from 'appium/support.js';
import picomatch from 'picomatch';

import {SUPPORTED_APP_EXTENSIONS} from '../extensions.js';

const REMOTE_APP_PATTERN = /^https?:\/\//i;
const DIRECTORY_WILDCARD_PATTERN = /[*?]/;
const MAX_WILDCARD_PATTERN_LENGTH = 512;
const MAX_LOGGED_MATCHES = 5;

interface WildcardMatchResult {
  selected: string;
  candidateCount: number;
  previewEntries: string[];
}

function toScanInput(filePath: string): string {
  return path.sep === '\\' ? filePath.replaceAll('\\', '/') : filePath;
}

/**
 * Escapes unescaped `(`, `)`, and `|` outside character classes and double-quoted
 * segments so picomatch treats them as literal filename characters when extglobs
 * are disabled.
 */
function escapeLiteralGrouping(pattern: string): string {
  let result = '';
  let inBracket = false;
  let bracketStart = -1;
  let inQuotes = false;

  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];

    if (ch === '\\') {
      result += ch;
      if (i + 1 < pattern.length) {
        result += pattern[++i];
      }
      continue;
    }

    if (inBracket) {
      result += ch;
      const isLiteralClosingBracket =
        ch === ']' && (i === bracketStart + 1 || (i === bracketStart + 2 && pattern[bracketStart + 1] === '^'));
      if (ch === ']' && !isLiteralClosingBracket) {
        inBracket = false;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = !inQuotes;
      result += ch;
      continue;
    }

    if (!inQuotes) {
      if (ch === '[' && pattern.indexOf(']', i + 1) !== -1) {
        inBracket = true;
        bracketStart = i;
        result += ch;
        continue;
      }
      if (ch === '(' || ch === ')' || ch === '|') {
        result += `\\${ch}`;
        continue;
      }
    }

    result += ch;
  }

  return result;
}

function getMatcherOptions(): picomatch.PicomatchOptions {
  return {
    dot: false,
    nocase: system.isWindows(),
    // Use `noextglob` instead of `noext` because `picomatch.scan` marks all patterns as non-glob when `noext: true`
    noextglob: true,
    nonegate: true,
    maxLength: MAX_WILDCARD_PATTERN_LENGTH,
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

async function findMatchingAppFile(
  dir: string,
  filePattern: string,
  appPath: string,
  matcherOptions: picomatch.PicomatchOptions,
  log?: AppiumLogger,
): Promise<WildcardMatchResult | undefined> {
  const isMatch = picomatch(filePattern, {
    ...matcherOptions,
    maxLength: Math.max(MAX_WILDCARD_PATTERN_LENGTH, filePattern.length),
  });
  const entries = await readDirectoryEntries(dir, appPath, log);
  const candidates = entries.filter((entry) => hasSupportedAppExtension(entry) && isMatch(entry)).sort();

  for (let i = 0; i < candidates.length; i++) {
    const fullPath = path.join(dir, candidates[i]);
    if (await isRegularFile(fullPath, log)) {
      const remaining = candidates.slice(i);
      return {
        selected: fullPath,
        candidateCount: remaining.length,
        previewEntries: remaining.slice(0, MAX_LOGGED_MATCHES),
      };
    }
  }

  return undefined;
}

/**
 * Resolves a local app path whose filename contains glob wildcard characters
 * (e.g. `/path/to/*.apk`) to a matching supported app file path (`.apk`/`.apks`).
 * When multiple supported entries match, candidates are sorted in lexicographical order,
 * a warning is logged, and the first regular file match is returned. Remote URLs, existing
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

  const normalizedFilePattern = escapeLiteralGrouping(filePattern);
  if (!picomatch.scan(normalizedFilePattern, matcherOptions).isGlob) {
    return appPath;
  }

  if (filePattern.length > MAX_WILDCARD_PATTERN_LENGTH) {
    throw new Error(
      `Wildcard pattern exceeds maximum length of ${MAX_WILDCARD_PATTERN_LENGTH} characters: '${appPath}'`,
    );
  }

  const match = await findMatchingAppFile(dir, normalizedFilePattern, appPath, matcherOptions, log);
  if (!match) {
    throw new Error(`No app file matched wildcard pattern '${appPath}'`);
  }
  if (match.candidateCount > 1) {
    const extraCount = match.candidateCount - match.previewEntries.length;
    const preview =
      extraCount > 0
        ? `${match.previewEntries.join(', ')}, ... (+${extraCount} more)`
        : match.previewEntries.join(', ');
    log?.warn(
      `Multiple entry names (${match.candidateCount}) matched wildcard pattern '${appPath}': ` +
        `${preview}. Selected file: '${match.selected}'`,
    );
  }
  return match.selected;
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
