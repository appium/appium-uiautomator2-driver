import assert from 'node:assert/strict';
import {before, describe, it} from 'node:test';

import {loadActionsCorpus} from './corpus.js';
import {caseIds, compareResponse, selectActionCases, type ActionCase} from './protocol.js';
import {createSessionOpener} from './session.js';

describe('Accepted W3C Actions corpus (HTTP only)', {concurrency: false}, () => {
  const selected = caseIds(process.env.APPIUM_ACTIONS_CASE);
  let cases: ActionCase[];
  let identity: string;
  let server: string;
  let openSession: ReturnType<typeof createSessionOpener>;

  before(async (context) => {
    const directory = process.env.APPIUM_ACTIONS_EXPORT;
    assert.ok(directory, 'Set APPIUM_ACTIONS_EXPORT to the pinned offline Actions export directory');
    const reader = process.env.APPIUM_ACTIONS_READER;
    assert.ok(reader, 'Set APPIUM_ACTIONS_READER to the reviewed standalone reader');
    const corpus = await loadActionsCorpus(directory, reader);
    cases = selectActionCases(corpus.vectors, selected);
    identity = corpus.identity;
    context.diagnostic(`${identity} | content and acceptance validated, Git history unchecked`);

    server = process.env.APPIUM_ACTIONS_URL ?? 'http://127.0.0.1:4723';
    assert.match(server, /^http:\/\/127\.0\.0\.1:[0-9]+$/, 'Use a dedicated loopback Appium server');
    const udid = process.env.APPIUM_ACTIONS_UDID ?? '';
    assert.match(udid, /^emulator-[0-9]+$/, 'Set APPIUM_ACTIONS_UDID to your disposable emulator serial');
    openSession = createSessionOpener(udid, (method, path, body) => http(server, method, path, body));
    const status = await http(server, 'GET', '/status');
    assert.equal(status.status, 200, 'Appium status request failed');
    assert.equal((status.body as {value?: {ready?: boolean}})?.value?.ready, true, 'Appium is not ready');
  });

  for (const [index, id] of selected.entries()) {
    it(id, async (context) => {
      const vector = cases[index]!;
      context.diagnostic(vector.description);

      const sessionPath = await openSession(id, context, Boolean(vector.setup) || vector.observe);
      const currentContext = await http(server, 'GET', `${sessionPath}/context`);
      assert.equal(currentContext.status, 200, `${id}: context preflight failed`);
      assert.equal((currentContext.body as {value?: unknown})?.value, 'NATIVE_APP', `${id}: expected native context`);

      const endpoint = `${sessionPath}/actions`;
      if (vector.setup) {
        const setup = await http(server, 'POST', endpoint, vector.setup);
        assert.equal(setup.status, 200, `${id}: input setup failed`);
        assert.equal((setup.body as {value?: unknown})?.value, null, `${id}: unexpected setup result`);
      }
      for (const [stepIndex, {request, response}] of vector.steps.entries()) {
        const actual = await http(server, request.method, endpoint, request.body);
        const value = (actual.body as {value?: {error?: string}})?.value;
        const outcome = value === null ? 'null' : (value?.error ?? 'other value');
        context.diagnostic(`${id} step ${stepIndex + 1}: HTTP ${actual.status} ${outcome}`);
        if (response) {
          const differences = compareResponse(response, actual.status, actual.body);
          assert.ok(!differences.length, `${id} step ${stepIndex + 1} | ${identity}\n${differences.join('\n')}`);
        } else if (actual.status >= 400) {
          break;
        }
      }
      if (vector.observe) {
        context.skip('Replayed for observation only. No HTTP verdict.');
      }
    });
  }
});

async function http(
  server: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<{status: number; body: unknown}> {
  // Budget for creation, context, setup, three commands, release and teardown.
  const timeout = method === 'POST' && path === '/session' ? 120_000 : 20_000;
  let response: Response;
  let text: string;
  try {
    response = await fetch(`${server}${path}`, {
      method,
      headers: body === undefined ? undefined : {'content-type': 'application/json; charset=utf-8'},
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
    });
    text = await response.text();
  } catch (cause) {
    throw new Error(`${method} ${path}: transport failed`, {cause});
  }
  try {
    return {status: response.status, body: JSON.parse(text) as unknown};
  } catch (cause) {
    throw new Error(`${method} ${path}: HTTP ${response.status} with a non-JSON response`, {cause});
  }
}
