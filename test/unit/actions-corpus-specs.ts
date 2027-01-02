import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, it, type TestContext} from 'node:test';

import {
  loadActionsCorpus,
  SPECIFICATION_URL,
  validateActionsExport,
  type Vector,
} from '../conformance/actions/corpus.js';
import {ACTION_IDS, compareResponse, selectActionCases} from '../conformance/actions/protocol.js';

describe('Actions corpus consumer', () => {
  it('accepts the complete manifest, ledger, records and cross-references', (t) => {
    const fixture = makeExport(t);
    assert.deepEqual(validateActionsExport(fixture.directory, fixture.lock), [fixture.vector]);
    assert.throws(() => loadActionsCorpus(fixture.directory), /SHA-256 mismatch/);
  });

  it('rejects changes to bytes, extra files, missing files and the separate ledger', (t) => {
    const {directory, lock, write, files} = makeExport(t);
    write('README.md', 'different bytes\n');
    assert.throws(() => validateActionsExport(directory, lock), /manifest SHA-256 mismatch/);
    write('README.md', files['README.md']);
    write('extra.txt', '');
    assert.throws(() => validateActionsExport(directory, lock), /manifest SHA-256 mismatch/);
    rmSync(join(directory, 'extra.txt'));
    rmSync(join(directory, 'README.md'));
    assert.throws(() => validateActionsExport(directory, lock), /manifest SHA-256 mismatch/);
    write('README.md', files['README.md']);
    write('review/review-status.json', '{}');
    assert.throws(() => validateActionsExport(directory, lock), /ledger SHA-256 mismatch/);
    rmSync(join(directory, 'review/review-status.json'));
    assert.throws(() => validateActionsExport(directory, lock), /Missing review\/review-status.json/);
  });

  it('rejects symlinks and nonportable paths even with an unchanged manifest', (t) => {
    const {directory, lock} = makeExport(t);
    symlinkSync('README.md', join(directory, 'link'));
    assert.throws(() => validateActionsExport(directory, lock), /regular corpus file/);
    rmSync(join(directory, 'link'));
    mkdirSync(join(directory, 'nonportable\n'));
    assert.throws(() => validateActionsExport(directory, lock), /Nonportable corpus path/);
  });

  it('checks the specification, review links, coverage, status and references after hashing', (t) => {
    const {directory, lock, files, ledger, vector, write, seal} = makeExport(t);
    const check = (path: string, data: unknown, error: RegExp) => {
      write(path, JSON.stringify(data));
      assert.throws(() => validateActionsExport(directory, seal()), error);
      write(path, files[path as keyof typeof files]);
      assert.deepEqual(seal(), lock);
    };

    check('specification.json', {url: 'https://example.test/', sha256: ledger.sha256}, /Specification URL/);
    check('review/review-status.json', {...ledger, corpusRevision: 'other'}, /Review corpus revision/);
    check('review/review-status.json', {...ledger, status: 'draft'}, /not accepted/);
    check(
      'review/review-status.json',
      {
        ...ledger,
        decisions: [ledger.decisions[0], {...ledger.decisions[1], previous: null}],
      },
      /Broken review decision link/,
    );
    check(
      'review/review-status.json',
      {
        ...ledger,
        decisions: [ledger.decisions[0], {...ledger.decisions[1], reviewer: ledger.decisions[0]!.reviewer}],
      },
      /distinct reviewers/,
    );
    check(
      'review/review-status.json',
      {
        ...ledger,
        decisions: [ledger.decisions[0], {...ledger.decisions[1], coveredIds: [vector.id]}],
      },
      /coverage mismatch/,
    );
    check('expected/example.json', [{...vector, status: 'draft'}], /record is not accepted/);
    check('expected/example.json', [vector, vector], /Duplicate requirement or vector ID/);
    check('expected/example.json', [{...vector, requirements: ['R-missing']}], /unknown requirement/);
  });

  it('selects exactly the requested IDs and keeps the raw request shapes', () => {
    const bodies = [7, {}, {actions: null}, {actions: [{id: 4}]}];
    const vectors = ACTION_IDS.map((id, index) => makeVector(id, bodies[index % bodies.length]));
    const cases = selectActionCases([...vectors].reverse());
    assert.deepEqual(
      cases.map(({id}) => id),
      ACTION_IDS,
    );
    assert.deepEqual(
      cases.slice(0, 4).map(({request}) => request),
      bodies.map((body) => ({method: 'POST', body})),
    );
    assert.throws(() => selectActionCases(vectors.slice(1)), /expected exactly one/);
    assert.throws(() => selectActionCases([...vectors, vectors[0]!]), /expected exactly one/);
    assert.throws(
      () => selectActionCases(vectors.map((vector) => ({...vector, scope: 'processing'}))),
      /command scope/,
    );
    assert.throws(
      () => selectActionCases(vectors.map((vector) => ({...vector, localCase: 'local'}))),
      /linked local result/,
    );
  });

  it('requires a present, exact success value and the specified error fields', () => {
    const success = {kind: 'success', status: 200, value: null} as const;
    assert.deepEqual(compareResponse(success, 200, {value: null}), []);
    assert.deepEqual(compareResponse(success, 200, {}), ['Missing response value']);
    assert.deepEqual(compareResponse(success, 200, {value: false}), ['value: expected null, received false']);

    const error = {
      kind: 'error',
      status: 400,
      error: 'invalid argument',
      stringFields: ['message', 'stacktrace'],
    } as const;
    const expected = {...error, stringFields: [...error.stringFields]};
    const body = {value: {error: 'invalid argument', message: 'anything', stacktrace: ''}};
    assert.deepEqual(compareResponse(expected, 400, body), []);
    assert.deepEqual(
      compareResponse(expected, 500, {
        value: {...body.value, error: 'unknown error', stacktrace: null},
      }),
      [
        'HTTP status: expected 400, received 500',
        "value.error: expected 'invalid argument', received 'unknown error'",
        'value.stacktrace: expected string, received object',
      ],
    );
    assert.deepEqual(compareResponse(expected, 200, {value: null}), [
      'HTTP status: expected 400, received 200',
      'Expected error object at value, received null',
    ]);
  });
});

function makeVector(id: string, body: unknown): Vector {
  return {
    id,
    description: 'Example',
    status: 'accepted',
    requirements: ['R-example'],
    scope: 'command',
    context: 'open',
    conditions: 'Open context, no prompt, idle queue.',
    initial: {sources: {}, cancel: []},
    steps: [{request: {method: 'POST', body}, response: {kind: 'success', status: 200, value: null}}],
  };
}

function makeExport(t: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), 'uia2-actions-corpus-'));
  t.after(() => rmSync(directory, {recursive: true, force: true}));
  mkdirSync(join(directory, 'expected'));
  mkdirSync(join(directory, 'review'));
  const vector = makeVector('T-example', {});
  const identity = {specification: SPECIFICATION_URL, sha256: hash('specification'), corpusRevision: 'fixture'};
  const decision = {...identity, coveredIds: ['R-example', 'T-example']};
  const ledger = {
    ...identity,
    status: 'accepted',
    lifecycle: ['draft', 'independently-reviewed', 'accepted'],
    decisions: [
      {
        ...decision,
        id: 'review',
        previous: null,
        from: 'draft',
        to: 'independently-reviewed',
        role: 'independent-reviewer',
        reviewer: {codexSessionId: 'reviewer'},
      },
      {
        ...decision,
        id: 'accept',
        previous: 'review',
        from: 'independently-reviewed',
        to: 'accepted',
        role: 'acceptor',
        reviewer: {codexSessionId: 'acceptor'},
      },
    ],
  };
  // Keep this in ASCII sort order so the fixture seal has its own fixed manifest order.
  const files = {
    'README.md': 'Fixture\n',
    'expected/example.json': JSON.stringify([vector]),
    'requirements.json': JSON.stringify([{id: 'R-example', status: 'accepted'}]),
    'specification.json': JSON.stringify({url: identity.specification, sha256: identity.sha256}),
    'review/review-status.json': JSON.stringify(ledger),
  };
  const written = new Map<string, string>();
  const write = (path: string, bytes: string) => {
    written.set(path, bytes);
    writeFileSync(join(directory, path), bytes);
  };
  for (const [path, bytes] of Object.entries(files)) {
    write(path, bytes);
  }
  const seal = () => ({
    format: 'appium-corpus-v1',
    corpusRevision: identity.corpusRevision,
    specificationSha256: identity.sha256,
    acceptanceCommit: 'a'.repeat(40),
    corpusSha256: hash(
      ['README.md', 'expected/example.json', 'requirements.json', 'specification.json']
        .map((path) => `${hash(written.get(path)!)}  ${path}\n`)
        .join(''),
    ),
    ledgerSha256: hash(written.get('review/review-status.json')!),
  });
  return {directory, write, vector, files, lock: seal(), ledger, seal};
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
