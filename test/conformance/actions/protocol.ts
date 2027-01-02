import assert from 'node:assert/strict';
import {inspect, isDeepStrictEqual} from 'node:util';

import type {Vector} from './corpus.js';

const ids = (group: string, numbers: number[]) => numbers.map((n) => `T-${group}-${String(n).padStart(3, '0')}`);
const range = (first: number, last: number) => Array.from({length: last - first + 1}, (_, index) => first + index);

/** Commands with no input setup. */
export const FRESH_IDS = ['T-S-001', ...ids('V', range(1, 11))];
/** Commands replayed with idle source setup. */
export const PREPARED_IDS = [
  ...ids('V', [...range(12, 25), 27, 28, 29, 33]),
  ...ids('W', range(1, 9)),
  ...ids('K', [1, 3, 5, 6, 8, 9]),
  ...ids('M', range(1, 6)),
  ...ids('X', [4, 16]),
];
/** Cases with strict HTTP assertions. */
export const ACTION_IDS = [...FRESH_IDS, ...PREPARED_IDS];
/** Cases replayed for observation without an HTTP verdict. */
export const OBSERVATION_IDS = [
  ...ids('S', [2, 3, 4]),
  'T-K-002',
  'T-K-007',
  'T-M-007',
  ...ids('V', [30, 31, 32]),
  'T-S-017',
  ...ids('T', [1, 2, 3, 4, 5, 8]),
  ...ids('W', range(11, 18)),
  ...ids('X', [1, 2, 3, 5, 6, 8]),
];

type Expectation = {status: number} & (
  | {kind: 'success'; value: unknown}
  | {kind: 'error'; error: string; stringFields: string[]}
);

interface Step {
  request: {method: 'POST'; body: unknown};
  response?: Expectation;
}

/** A single isolated session with optional setup and ordered requests. */
export interface ActionCase {
  id: string;
  description: string;
  setup?: {actions: unknown[]};
  steps: Step[];
  observe: boolean;
}

/** Choose the strict suite, raw observations or a single exact ID. Fail before starting Appium on a typo. */
export function caseIds(selection?: string): string[] {
  if (selection === undefined) {
    return ACTION_IDS;
  }
  if (selection === 'observe') {
    return OBSERVATION_IDS;
  }
  assert(
    ACTION_IDS.includes(selection) || OBSERVATION_IDS.includes(selection),
    `Unsupported Actions case: ${selection}`,
  );
  return [selection];
}

/** Keep observation requests separate from resolved HTTP expectations. */
export function selectActionCases(vectors: Vector[], selected = ACTION_IDS): ActionCase[] {
  return selected.map((id) => {
    const matches = vectors.filter((vector) => vector.id === id);
    assert.equal(matches.length, 1, `${id}: expected exactly one accepted vector`);
    const [vector] = matches;
    const observe = OBSERVATION_IDS.includes(id);
    assert(observe || ACTION_IDS.includes(id), `${id}: unsupported ID`);
    assert.equal(vector.status, 'accepted', `${id}: record is not accepted`);
    assert.equal(vector.scope, 'command', `${id}: expected command scope`);
    assert.equal(vector.context, 'open', `${id}: expected an open context`);
    if (!observe) {
      assert(!Object.hasOwn(vector, 'localCase'), `${id}: linked local result cannot supply an HTTP expectation`);
      const conditions =
        id === 'T-V-019'
          ? 'Open context, no prompt, idle queue. Assume "ab" consists of two code points and two separate grapheme clusters.'
          : /^(First use in an open|Open) context, no prompt, idle queue\.$/;
      if (typeof conditions === 'string') {
        assert.equal(vector.conditions, conditions);
      } else {
        assert.match(vector.conditions, conditions, `${id}: unsupported conditions`);
      }
    }
    const setup = prepare(vector, observe);
    assert(vector.steps.length > 0, `${id}: missing steps`);
    const steps = vector.steps.map((raw) => {
      const {request, response} = raw as Step;
      assert(request?.method === 'POST' && Object.hasOwn(request, 'body'), `${id}: unsupported request`);
      if (observe) {
        return {request};
      }
      assert(response && Number.isInteger(response.status), `${id}: missing HTTP status expectation`);
      assert(
        (response.kind === 'success' && Object.hasOwn(response, 'value')) ||
          (response.kind === 'error' &&
            typeof response.error === 'string' &&
            Array.isArray(response.stringFields) &&
            response.stringFields.every((field) => typeof field === 'string')),
        `${id}: missing resolved HTTP expectation`,
      );
      return {request, response};
    });
    return {id, description: vector.description, setup, steps, observe};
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

function prepare(vector: Vector, observe: boolean) {
  const {id, initial} = vector;
  if (FRESH_IDS.includes(id) || id === 'T-S-017') {
    assert.deepEqual(initial, {sources: {}, cancel: []}, `${id}: unsupported initial state`);
    return;
  }
  const {sources, cancel} = initial as {
    sources: Record<string, {type: string; subtype?: string}>;
    cancel: {id: string; type: string; value: string}[];
  };
  assert(Object.keys(sources).length > 0, `${id}: expected input sources`);
  if (!observe) {
    assert.deepEqual(cancel, [], `${id}: cannot establish pressed state`);
  }
  const actions = Object.entries(sources).map(([sourceId, source]) => {
    const {type} = source;
    const held = cancel.filter((item) => item.id === sourceId);
    if (type === 'pointer') {
      assert(observe && id === 'T-S-004');
      return {id: sourceId, type, parameters: {pointerType: source.subtype}, actions: []};
    }
    assert(['key', 'none', 'wheel'].includes(type), `${id}: unsupported input type`);
    if (!observe) {
      const idle = type === 'key' ? {type, pressed: [], alt: false, ctrl: false, shift: false, meta: false} : {type};
      assert.deepEqual(source, idle, `${id}: expected an idle source`);
    }
    return {
      id: sourceId,
      type,
      actions: held.map((item) => {
        assert(type === 'key' && item.type === 'keyUp' && typeof item.value === 'string');
        return {type: 'keyDown', value: item.value};
      }),
    };
  });
  return {actions};
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function projectValue(value: unknown): unknown {
  return isObject(value) && typeof value.error === 'string' ? {error: value.error} : value;
}
