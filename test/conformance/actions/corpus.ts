import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const DISTRIBUTION_COMMIT = 'd7b0d38b3d4fe444be5ee6a93882cf94f0ff4512';
const LOCK_SHA256 = '03d8b2361918cd5287ad9f00328dcb99b14e4d4e08e71b3409b921574aff1d84';
const CONSUMER_SHA256 = 'e652c0d5c9c06474d1dfb9afc615d2d9a532104231d1fa950a6ce9291c377862';

export interface Vector {
  id: string;
  status: string;
  description: string;
  requirements: string[];
  scope: string;
  context?: string;
  localCase?: string;
  conditions: string;
  initial: unknown;
  steps: unknown[];
}

interface Export {
  vectors: Vector[];
  specification: {url: string};
}

interface Reader {
  loadActions(directory: string, lock: object): Export;
  fetchActions(commit: string, directory: string, lock: object): Export;
}

/** Verify the reviewed lock independently of both the reader and the data. */
export function readLock() {
  const bytes = readFileSync(new URL('../../../../test/conformance/actions/actions.lock.json', import.meta.url));
  assert.equal(sha256(bytes), LOCK_SHA256, 'Pinned Actions lock SHA-256 mismatch');
  return JSON.parse(bytes.toString('utf8')) as {
    corpusRevision: string;
    corpusSha256: string;
    ledgerSha256: string;
    specificationSha256: string;
    acceptanceCommit: string;
  };
}

/** Run only the independently pinned, locally provisioned reader, using the exact bytes checked. */
export async function loadActionsCorpus(directory: string, readerPath: string, retrieve = false) {
  const lock = readLock();
  const bytes = readFileSync(readerPath);
  assert.equal(sha256(bytes), CONSUMER_SHA256, 'Pinned Actions reader SHA-256 mismatch');
  // Keep the encoded source out of stack traces when an export fails validation.
  const sourceBytes = Buffer.concat([bytes, Buffer.from('\n//# sourceURL=appium-actions-consumer.mjs')]);
  const reader = (await import('data:text/javascript;base64,' + sourceBytes.toString('base64'))) as Reader;
  const {vectors, specification} = retrieve
    ? reader.fetchActions(DISTRIBUTION_COMMIT, directory, lock)
    : reader.loadActions(directory, lock);
  const source = retrieve ? 'fetched commit' : 'configured commit (offline source unverified)';
  const identity =
    `${lock.corpusRevision} | ${source} ${DISTRIBUTION_COMMIT} | acceptance ${lock.acceptanceCommit}` +
    ` | lock SHA-256 ${LOCK_SHA256} | corpus SHA-256 ${lock.corpusSha256}` +
    ` | ledger SHA-256 ${lock.ledgerSha256} | ${specification.url} SHA-256 ${lock.specificationSha256}`;
  return {vectors, identity};
}

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}
