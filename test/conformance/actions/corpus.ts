import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstatSync, readFileSync, readdirSync} from 'node:fs';
import {join, resolve} from 'node:path';

export const DISTRIBUTION_COMMIT = 'd7b0d38b3d4fe444be5ee6a93882cf94f0ff4512';
export const SPECIFICATION_URL = 'https://www.w3.org/TR/2026/WD-webdriver2-20261223/';
const LOCK_SHA256 = '03d8b2361918cd5287ad9f00328dcb99b14e4d4e08e71b3409b921574aff1d84';
const LEDGER_PATH = 'review/review-status.json';
const LIFECYCLE = ['draft', 'independently-reviewed', 'accepted'];

interface CorpusLock {
  format: string;
  corpusRevision: string;
  corpusSha256: string;
  ledgerSha256: string;
  specificationSha256: string;
  acceptanceCommit: string;
}

interface RecordStatus {
  id: string;
  status: string;
}

export interface Vector extends RecordStatus {
  description: string;
  requirements: string[];
  scope: string;
  context?: string;
  localCase?: string;
  conditions: string;
  initial: unknown;
  steps: unknown[];
}

interface ReviewIdentity {
  specification: string;
  sha256: string;
  corpusRevision: string;
}

interface Decision extends ReviewIdentity {
  id: string;
  previous: string | null;
  reviewer: {codexSessionId: string};
  role: string;
  from: string;
  to: string;
  coveredIds: string[];
}

interface Ledger extends ReviewIdentity {
  status: string;
  lifecycle: string[];
  decisions: Decision[];
}

/** Validate the offline export against the separately reviewed lock in the driver checkout. */
export function loadActionsCorpus(directory: string): {vectors: Vector[]; identity: string} {
  const lockPath = new URL('../../../../test/conformance/actions/actions.lock.json', import.meta.url);
  const bytes = readFileSync(lockPath);
  assert.equal(sha256(bytes), LOCK_SHA256, 'Pinned Actions lock SHA-256 mismatch');
  const lock = parse<CorpusLock>(bytes);
  const vectors = validateActionsExport(directory, lock);
  const identity =
    `${lock.corpusRevision} | distribution ${DISTRIBUTION_COMMIT} | acceptance ${lock.acceptanceCommit}` +
    ` | lock SHA-256 ${LOCK_SHA256} | corpus SHA-256 ${lock.corpusSha256}` +
    ` | ledger SHA-256 ${lock.ledgerSha256} | ${SPECIFICATION_URL} SHA-256 ${lock.specificationSha256}`;
  return {vectors, identity};
}

/** Validate export bytes and acceptance metadata against a trusted lock before returning vectors. */
export function validateActionsExport(directory: string, lock: CorpusLock): Vector[] {
  assert.equal(lock.format, 'appium-corpus-v1', 'Unsupported Actions lock format');
  const root = resolve(directory);
  assert.ok(lstatSync(root).isDirectory(), `Expected an Actions export directory at ${root}`);
  const files = readFiles(root);
  const ledgerBytes = files.get(LEDGER_PATH);
  assert.ok(ledgerBytes, `Missing ${LEDGER_PATH}`);
  assert.equal(sha256(ledgerBytes), lock.ledgerSha256, 'Review ledger SHA-256 mismatch');
  files.delete(LEDGER_PATH);

  const manifest = [...files.keys()]
    .sort()
    .map((path) => `${sha256(files.get(path)!)}  ${path}\n`)
    .join('');
  assert.equal(sha256(manifest), lock.corpusSha256, 'Actions corpus manifest SHA-256 mismatch');

  const specification = parse<{url: string; sha256: string}>(files.get('specification.json'));
  assert.equal(specification.url, SPECIFICATION_URL, 'Specification URL mismatch');
  assert.equal(specification.sha256, lock.specificationSha256, 'Specification SHA-256 mismatch');

  const ledger = parse<Ledger>(ledgerBytes);
  assert.equal(ledger.status, 'accepted', 'Actions export is not accepted');
  assert.deepEqual(ledger.lifecycle, LIFECYCLE, 'Invalid review lifecycle');
  assert.equal(ledger.decisions.length, 2, 'Expected two review decisions');

  const requirements = readRecords<RecordStatus>(files.get('requirements.json'));
  const vectorPaths = [...files.keys()].filter((path) => /^expected\/[^/]+\.json$/.test(path));
  assert.ok(vectorPaths.length, 'Missing expected/*.json');
  const vectors = vectorPaths.flatMap((path) => readRecords<Vector>(files.get(path)));
  const ids = [...requirements, ...vectors].map(({id}) => id).sort();
  assert.equal(new Set(ids).size, ids.length, 'Duplicate requirement or vector ID');

  const requirementIds = new Set(requirements.map(({id}) => id));
  for (const vector of vectors) {
    assert.ok(Array.isArray(vector.requirements) && vector.requirements.length, `${vector.id}: missing requirements`);
    for (const id of vector.requirements) {
      assert.ok(requirementIds.has(id), `${vector.id}: unknown requirement ${id}`);
    }
  }

  const reviewers = new Set<string>();
  const decisionIds = new Set<string>();
  let previous: string | null = null;
  for (const [index, decision] of ledger.decisions.entries()) {
    assert.ok(
      typeof decision.id === 'string' && decision.id.length && !decisionIds.has(decision.id),
      'Invalid decision ID',
    );
    assert.equal(decision.previous, previous, 'Broken review decision link');
    assert.equal(decision.from, LIFECYCLE[index], 'Unexpected previous review status');
    assert.equal(decision.to, LIFECYCLE[index + 1], 'Unexpected next review status');
    assert.equal(decision.role, ['independent-reviewer', 'acceptor'][index], 'Unexpected review role');
    const reviewer = decision.reviewer.codexSessionId;
    assert.ok(
      typeof reviewer === 'string' && reviewer.length && !reviewers.has(reviewer),
      'Expected distinct reviewers',
    );
    assert.deepEqual(decision.coveredIds, ids, 'Review decision coverage mismatch');
    checkReviewIdentity(decision, lock);
    decisionIds.add(decision.id);
    reviewers.add(reviewer);
    previous = decision.id;
  }
  checkReviewIdentity(ledger, lock);
  return vectors;
}

function checkReviewIdentity(review: ReviewIdentity, lock: CorpusLock): void {
  assert.equal(review.specification, SPECIFICATION_URL, 'Review specification URL mismatch');
  assert.equal(review.sha256, lock.specificationSha256, 'Review specification SHA-256 mismatch');
  assert.equal(review.corpusRevision, lock.corpusRevision, 'Review corpus revision mismatch');
}

function readFiles(root: string, directory = '', files = new Map<string, Buffer>()): Map<string, Buffer> {
  for (const name of readdirSync(join(root, directory))) {
    assert.ok(!/[^A-Za-z0-9._-]/.test(name), `Nonportable corpus path: ${join(directory, name)}`);
    const path = directory ? `${directory}/${name}` : name;
    const absolute = join(root, path);
    const entry = lstatSync(absolute);
    if (entry.isDirectory()) {
      readFiles(root, path, files);
    } else {
      assert.ok(entry.isFile(), `Expected a regular corpus file at ${path}`);
      files.set(path, readFileSync(absolute));
    }
  }
  return files;
}

function readRecords<T extends RecordStatus>(bytes: Buffer | undefined): T[] {
  const records = parse<T[]>(bytes);
  assert.ok(Array.isArray(records) && records.length, 'Expected a nonempty array of records');
  for (const {id, status} of records) {
    assert.ok(typeof id === 'string' && id.length, 'Missing record ID');
    assert.equal(status, 'accepted', `${id}: record is not accepted`);
  }
  return records;
}

function parse<T>(bytes: Buffer | undefined): T {
  assert.ok(bytes, 'Missing corpus JSON file');
  return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes)) as T;
}

function sha256(bytes: Buffer | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}
