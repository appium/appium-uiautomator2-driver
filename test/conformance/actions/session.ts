import assert from 'node:assert/strict';
import type {TestContext} from 'node:test';

type Transport = (method: string, path: string, body?: unknown) => Promise<{status: number; body: unknown}>;

/** Block further creation until the previous native session has been positively released. */
export function createSessionOpener(udid: string, http: Transport) {
  let pending: string | undefined;
  return async (id: string, context: Pick<TestContext, 'after' | 'diagnostic'>, release = false): Promise<string> => {
    assert.ok(!pending, `${id}: session state uncertain after ${pending}, aborting before creation`);
    pending = id;
    const creation = await http('POST', '/session', {
      capabilities: {
        alwaysMatch: {
          platformName: 'Android',
          'appium:automationName': 'UiAutomator2',
          'appium:udid': udid,
        },
      },
    });
    const sessionId = (creation.body as {value?: {sessionId?: string}})?.value?.sessionId;
    if (typeof sessionId !== 'string' || !sessionId || sessionId === '.' || sessionId === '..') {
      throw new Error(`${id}: creating native session failed (HTTP ${creation.status}, no valid session ID)`);
    }
    const path = `/session/${encodeURIComponent(sessionId)}`;
    context.after(async () => {
      let releaseFailed = false;
      if (release) {
        try {
          const result = await http('DELETE', path + '/actions');
          assert.equal(result.status, 200, `${id}: releasing actions failed`);
          assert.equal((result.body as {value?: unknown})?.value, null, `${id}: release not confirmed`);
        } catch (error) {
          releaseFailed = true;
          context.diagnostic(`${id}: Release Actions failed: ${String(error)}`);
        }
      }
      try {
        const cleanup = await http('DELETE', path);
        assert.equal(cleanup.status, 200, `${id}: deleting native session failed (HTTP ${cleanup.status})`);
        assert.equal((cleanup.body as {value?: unknown})?.value, null, `${id}: deletion not confirmed`);
        assert(!releaseFailed, `${id}: release failed before session deletion`);
        pending = undefined;
      } catch (error) {
        // node:test can report only the case failure if its after hook fails as well.
        context.diagnostic(`${id}: cleanup failed: ${String(error)}`);
        throw error;
      }
    });
    assert.equal(creation.status, 200, `${id}: creating native session failed`);
    return path;
  };
}
