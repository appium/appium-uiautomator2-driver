import assert from 'node:assert/strict';
import {before, describe, it} from 'node:test';

import {loadActionsCorpus} from './corpus.js';
import {ACTION_IDS, compareResponse, selectActionCases, type ActionCase} from './protocol.js';

describe('Accepted W3C Actions corpus (HTTP only)', {concurrency: false}, () => {
  let cases: ActionCase[];
  let identity: string;
  let server: string;
  let udid: string;

  before(async (context) => {
    const directory = process.env.APPIUM_ACTIONS_EXPORT;
    assert.ok(directory, 'Set APPIUM_ACTIONS_EXPORT to the pinned offline Actions export directory');
    const corpus = loadActionsCorpus(directory);
    cases = selectActionCases(corpus.vectors);
    identity = corpus.identity;
    context.diagnostic(`${identity} | content and acceptance validated, Git history unchecked`);

    server = process.env.APPIUM_ACTIONS_URL ?? 'http://127.0.0.1:4723';
    assert.match(server, /^http:\/\/127\.0\.0\.1:[0-9]+$/, 'Use a dedicated loopback Appium server');
    udid = process.env.APPIUM_ACTIONS_UDID ?? '';
    assert.match(udid, /^emulator-[0-9]+$/, 'Set APPIUM_ACTIONS_UDID to your disposable emulator serial');
    const status = await http(server, 'GET', '/status');
    assert.equal(status.status, 200, 'Appium status request failed');
    assert.equal((status.body as {value?: {ready?: boolean}})?.value?.ready, true, 'Appium is not ready');
  });

  for (const [index, id] of ACTION_IDS.entries()) {
    it(id, async (context) => {
      const vector = cases[index]!;
      context.diagnostic(vector.description);

      let sessionPath: string | undefined;
      context.after(async () => {
        if (sessionPath) {
          const cleanup = await http(server, 'DELETE', sessionPath);
          assert.equal(cleanup.status, 200, `${id}: deleting native session failed`);
        }
      });
      const creation = await http(server, 'POST', '/session', {
        capabilities: {
          alwaysMatch: {
            platformName: 'Android',
            'appium:automationName': 'UiAutomator2',
            'appium:udid': udid,
          },
        },
      });
      const sessionId = (creation.body as {value?: {sessionId?: string}})?.value?.sessionId;
      if (typeof sessionId === 'string' && sessionId) {
        sessionPath = `/session/${encodeURIComponent(sessionId)}`;
      }
      assert.equal(creation.status, 200, `${id}: creating native session failed`);
      assert.ok(sessionPath, `${id}: Appium did not return a session ID`);

      const currentContext = await http(server, 'GET', `${sessionPath}/context`);
      assert.equal(currentContext.status, 200, `${id}: context preflight failed`);
      assert.equal((currentContext.body as {value?: unknown})?.value, 'NATIVE_APP', `${id}: expected native context`);

      const {request, response} = vector;
      const actual = await http(
        server,
        request.method,
        `${sessionPath}/actions`,
        request.method === 'POST' ? request.body : undefined,
      );
      const differences = compareResponse(response, actual.status, actual.body);
      assert.ok(!differences.length, `${id} | ${identity}\n${differences.join('\n')}`);
      context.diagnostic(
        `HTTP ${actual.status} ${response.kind === 'error' ? response.error : JSON.stringify(response.value)}`,
      );
    });
  }
});

async function http(
  server: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<{status: number; body: unknown}> {
  const response = await fetch(`${server}${path}`, {
    method,
    headers: body === undefined ? undefined : {'content-type': 'application/json; charset=utf-8'},
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(120_000),
  });
  const text = await response.text();
  try {
    return {status: response.status, body: JSON.parse(text) as unknown};
  } catch (cause) {
    throw new Error(`${method} ${path}: HTTP ${response.status} with a non-JSON response`, {cause});
  }
}
