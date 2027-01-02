import assert from 'node:assert/strict';
import {inspect, isDeepStrictEqual} from 'node:util';

import type {Vector} from './corpus.js';

export const ACTION_IDS = [
  'T-S-001',
  'T-V-001',
  'T-V-002',
  'T-V-003',
  'T-V-004',
  'T-V-005',
  'T-V-006',
  'T-V-007',
  'T-V-008',
  'T-V-009',
  'T-V-010',
  'T-V-011',
];

type Expectation = {status: number} & (
  | {kind: 'success'; value: unknown}
  | {kind: 'error'; error: string; stringFields: string[]}
);

interface Step {
  request: {method: 'POST'; body: unknown} | {method: 'DELETE'};
  response: Expectation;
}

export interface ActionCase {
  id: string;
  description: string;
  request: Step['request'];
  response: Expectation;
}

/** Select the single-command vectors that can run in a fresh, idle session. */
export function selectActionCases(vectors: Vector[]): ActionCase[] {
  return ACTION_IDS.map((id) => {
    const matches = vectors.filter((vector) => vector.id === id);
    assert.equal(matches.length, 1, `${id}: expected exactly one accepted vector`);
    const [vector] = matches;
    assert.equal(vector.status, 'accepted', `${id}: record is not accepted`);
    assert.equal(vector.scope, 'command', `${id}: expected command scope`);
    assert.equal(vector.context, 'open', `${id}: expected an open context with no prompt`);
    assert.deepEqual(vector.initial, {sources: {}, cancel: []}, `${id}: unsupported initial state`);
    assert.match(
      vector.conditions,
      /^(First use in an open|Open) context, no prompt, idle queue\.$/,
      `${id}: unsupported conditions`,
    );
    assert.equal(vector.steps.length, 1, `${id}: expected exactly one command`);

    // The trusted export binds the full vector. Check the subset this runner can execute.
    const step = vector.steps[0] as Step;
    assert.ok(!Object.hasOwn(vector, 'localCase'), `${id}: linked local result cannot supply an HTTP expectation`);
    const {request, response} = step;
    assert.ok(
      request &&
        ((request.method === 'POST' && Object.hasOwn(request, 'body')) ||
          (request.method === 'DELETE' && !Object.hasOwn(request, 'body'))),
      `${id}: unsupported request`,
    );
    assert.ok(response && Number.isInteger(response.status), `${id}: missing HTTP status expectation`);
    assert.ok(
      (response.kind === 'success' && Object.hasOwn(response, 'value')) ||
        (response.kind === 'error' &&
          typeof response.error === 'string' &&
          Array.isArray(response.stringFields) &&
          response.stringFields.every((field) => typeof field === 'string')),
      `${id}: missing resolved HTTP expectation`,
    );
    return {id, description: vector.description, request, response};
  });
}

/** Compare only the status, success value or error projection defined by the case. */
export function compareResponse(expected: Expectation, status: number, body: unknown): string[] {
  const differences: string[] = [];
  if (status !== expected.status) {
    differences.push(`HTTP status: expected ${expected.status}, received ${status}`);
  }
  if (!isObject(body) || !Object.hasOwn(body, 'value')) {
    differences.push('Missing response value');
    return differences;
  }
  if (expected.kind === 'success') {
    if (!isDeepStrictEqual(body.value, expected.value)) {
      differences.push(`value: expected ${inspect(expected.value)}, received ${inspect(projectValue(body.value))}`);
    }
    return differences;
  }
  if (!isObject(body.value)) {
    differences.push(`Expected error object at value, received ${inspect(body.value)}`);
    return differences;
  }
  if (!Object.hasOwn(body.value, 'error') || body.value.error !== expected.error) {
    differences.push(`value.error: expected ${inspect(expected.error)}, received ${inspect(body.value.error)}`);
  }
  for (const field of expected.stringFields) {
    if (!Object.hasOwn(body.value, field) || typeof body.value[field] !== 'string') {
      differences.push(`value.${field}: expected string, received ${typeof body.value[field]}`);
    }
  }
  return differences;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function projectValue(value: unknown): unknown {
  return isObject(value) && typeof value.error === 'string' ? {error: value.error} : value;
}
