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
const POSIX_CLASS_NAMES = new Set(Object.keys(picomatch.constants.POSIX_REGEX_SOURCE));

interface WildcardMatchResult {
  selected: string;
  candidateCount: number;
  previewEntries: string[];
}

function toScanInput(filePath: string): string {
  return path.sep === '\\' ? filePath.replaceAll('\\', '/') : filePath;
}

/**
 * Finds the closing `]` for a character class starting at `openIndex`, matching
 * picomatch's handling of leading literal `]`, backslash escapes, and POSIX
 * classes such as `[:digit:]`. Returns `-1` when the bracket expression is
 * unclosed (e.g. `[]` or `[^]`).
 */
function findClosingBracket(pattern: string, openIndex: number): number {
  let i = openIndex + 1;
  if (i < pattern.length && pattern[i] === '^') {
    i++;
  }
  if (i < pattern.length && pattern[i] === ']') {
    i++;
  }

  while (i < pattern.length) {
    const ch = pattern[i];
    if (ch === '\\') {
      let backslashes = 1;
      while (i + backslashes < pattern.length && pattern[i + backslashes] === '\\') {
        backslashes++;
      }
      // Picomatch collapses 3+ trailing backslashes and consumes the next character as escaped
      i += backslashes >= 4 || backslashes % 2 === 1 ? backslashes + 1 : backslashes;
      continue;
    }

    if (ch === '[' && pattern[i + 1] === ':') {
      const colonEnd = pattern.indexOf(':', i + 2);
      if (colonEnd !== -1 && POSIX_CLASS_NAMES.has(pattern.slice(i + 2, colonEnd))) {
        i = colonEnd + 2;
        continue;
      }
    }

    if (ch === ']') {
      return i;
    }

    i++;
  }

  return -1;
}

/**
 * Escapes unescaped `"`, `(`, `)`, `|`, and unclosed `[` outside closed
 * character classes so picomatch treats them as literal filename characters
 * when extglobs are disabled.
 */
function escapeLiteralGrouping(pattern: string): string {
  let result = '';

  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];

    if (ch === '\\') {
      result += ch;
      if (i + 1 < pattern.length) {
        result += pattern[++i];
      }
      continue;
    }

    if (ch === '[') {
      const closeIndex = findClosingBracket(pattern, i);
      if (closeIndex !== -1) {
        result += pattern.slice(i, closeIndex + 1);
        i = closeIndex;
      } else {
        result += '\\[';
      }
      continue;
    }

    if (ch === '"' || ch === '(' || ch === ')' || ch === '|') {
      result += `\\${ch}`;
      continue;
    }

    result += ch;
  }

  return result;
}

function hasUnsafeParseState(state: picomatch.MatcherWithState['state']): boolean {
  if (state.quotes !== 0) {
    return true;
  }

  for (const token of state.tokens) {
    if (token.type === 'paren') {
      return true;
    }
    if (token.type === 'bracket' && token.value.startsWith('[')) {
      if (!token.value.endsWith(']')) {
        return true;
      }
      let trailingBackslashes = 0;
      for (let i = token.value.length - 2; i >= 0 && token.value[i] === '\\'; i--) {
        trailingBackslashes++;
      }
      if (trailingBackslashes % 2 === 1) {
        return true;
      }
    }
  }

  return false;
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
  const isMatch = picomatch(
    filePattern,
    {
      ...matcherOptions,
      fastpaths: false,
      maxLength: Math.max(MAX_WILDCARD_PATTERN_LENGTH, filePattern.length),
    },
    true,
  );
  if (hasUnsafeParseState(isMatch.state)) {
    throw new Error(`Unsupported wildcard pattern '${appPath}'`);
  }
  const entries = await readDirectoryEntries(dir, appPath, log);
  const candidates = entries.filter((entry) => hasSupportedAppExtension(entry) && isMatch(entry)).sort();

  for (let i = 0; i < candidates.length; i++) {
    const fullPath = path.join(dir, candidates[i]);
    if (await isRegularFile(fullPath, log)) {
      return {
        selected: fullPath,
        candidateCount: candidates.length,
        previewEntries: candidates.slice(0, MAX_LOGGED_MATCHES),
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

  if (filePattern.length > MAX_WILDCARD_PATTERN_LENGTH) {
    throw new Error(
      `Wildcard pattern exceeds maximum length of ${MAX_WILDCARD_PATTERN_LENGTH} characters: '${appPath}'`,
    );
  }

  const normalizedFilePattern = escapeLiteralGrouping(filePattern);
  if (!picomatch.scan(normalizedFilePattern, matcherOptions).isGlob) {
    return appPath;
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
