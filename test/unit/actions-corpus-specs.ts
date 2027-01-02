import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {loadActionsCorpus, readLock, type Vector} from '../conformance/actions/corpus.js';
import {ACTION_IDS, compareResponse, selectActionCases} from '../conformance/actions/protocol.js';
import {createSessionOpener} from '../conformance/actions/session.js';

describe('Actions corpus consumer', () => {
  it('checks the reviewed lock and rejects unrelated reader bytes before import', async () => {
    assert.equal(readLock().corpusRevision, 'actions-draft-3');
    await assert.rejects(loadActionsCorpus('unused', import.meta.filename), /reader SHA-256 mismatch/);
  });

  it('stops creating sessions after an ambiguous creation failure', async (t) => {
    let calls = 0;
    const open = createSessionOpener('emulator-5580', async () => {
      calls++;
      throw new Error('response lost');
    });
    await assert.rejects(open('first', t), /response lost/);
    await assert.rejects(open('second', t), /session state uncertain/);
    assert.equal(calls, 1);
  });

  it('requires confirmed cleanup before advancing to the next case', async () => {
    for (const status of [200, 500]) {
      const calls: string[] = [];
      let cleanup: () => Promise<unknown>;
      const diagnostics: string[] = [];
      const context = {
        diagnostic(message: string) {
          diagnostics.push(message);
        },
        after(fn: () => unknown) {
          cleanup = async () => fn();
        },
      };
      const open = createSessionOpener('emulator-5580', async (method) => {
        calls.push(method);
        if (method === 'POST') {
          return {status: 200, body: {value: {sessionId: 'example'}}};
        }
        return {status, body: {value: null}};
      });
      assert.equal(await open('first', context), '/session/example');
      if (status === 500) {
        await assert.rejects(cleanup!(), /deleting native session failed/);
        assert.match(diagnostics[0]!, /first: cleanup failed: .*HTTP 500/);
        await assert.rejects(open('second', context), /session state uncertain/);
        assert.deepEqual(calls, ['POST', 'DELETE']);
      } else {
        await cleanup!();
        await open('second', context);
        await cleanup!();
        assert.deepEqual(calls, ['POST', 'DELETE', 'POST', 'DELETE']);
      }
    }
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
