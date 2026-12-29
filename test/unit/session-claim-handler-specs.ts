import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {describe, it, beforeEach, afterEach} from 'node:test';

import type {IAppiumIpc, IpcData, IpcMessage} from '@appium/types';
import {node} from 'appium/support.js';
import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../lib/driver.js';
import {
  resetDriverInstanceIpcForTesting,
  SessionClaimHandler,
  sessionClaimHandler,
  setSharedIpcForTesting,
} from '../../lib/session-claim-handler.js';

class MockIpcSubscription extends EventEmitter {
  isActive = true;

  constructor(public topic: string) {
    super();
  }

  unsubscribe(): boolean {
    if (!this.isActive) {
      return false;
    }
    this.isActive = false;
    this.removeAllListeners();
    return true;
  }
}

/* eslint-disable @typescript-eslint/no-unused-vars */
class MockIpc {
  subscriptions: MockIpcSubscription[] = [];
  lastMessages = new Map<string, IpcMessage<IpcData>>();

  subscribe<T extends IpcData>(topic: string, _subscriber: string): MockIpcSubscription {
    const subscription = new MockIpcSubscription(topic);
    this.subscriptions.push(subscription);
    return subscription;
  }

  unsubscribe(_topic: string, _subscriber: string): boolean {
    return false;
  }

  getMessage<T extends IpcData>(topic: string): IpcMessage<T> | undefined {
    return this.lastMessages.get(topic) as IpcMessage<T> | undefined;
  }

  async publish<T extends IpcData>(topic: string, publisher: string, data: T): Promise<void> {
    const message: IpcMessage<T> = {
      publisher,
      timestampMs: Date.now(),
      topic,
      data,
    };
    this.lastMessages.set(topic, message);
    for (const subscription of this.subscriptions) {
      if (subscription.topic === topic) {
        subscription.emit('message', message);
      }
    }
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

describe('SessionClaimHandler', function () {
  let sandbox: sinon.SinonSandbox;
  let mockIpc: MockIpc;

  beforeEach(function () {
    sandbox = sinon.createSandbox();
    mockIpc = new MockIpc();
    setSharedIpcForTesting(mockIpc as unknown as IAppiumIpc);
  });

  afterEach(function () {
    sandbox.restore();
    resetDriverInstanceIpcForTesting();
  });

  function makeDriver(overrides: Partial<AndroidUiautomator2Driver> = {}): AndroidUiautomator2Driver {
    return {
      sessionId: 'new-session',
      opts: {
        udid: 'device-1',
      },
      log: {
        info: sandbox.stub(),
        debug: sandbox.stub(),
        warn: sandbox.stub(),
      },
      startUnexpectedShutdown: sandbox.stub().resolves(),
      ...overrides,
    } as unknown as AndroidUiautomator2Driver;
  }

  const caps = {firstMatch: [{}], alwaysMatch: {'appium:udid': 'device-1'}};

  function makeStartingDriver() {
    const driver = new AndroidUiautomator2Driver({} as any, false);
    sandbox.stub(driver, 'getDeviceInfoFromCaps').resolves({udid: 'device-1', emPort: false} as any);
    sandbox.stub(driver, 'createADB').resolves({stopLogcat: sandbox.stub().resolves()} as any);
    sandbox.stub(driver, 'prepareSessionApp').resolves();
    return driver;
  }

  it('only starts the last claimant when three requests arrive together', async function () {
    const drivers = [makeStartingDriver(), makeStartingDriver(), makeStartingDriver()];
    const starts = drivers.map((driver) => sandbox.stub(driver, 'startUiAutomator2Session').resolves({} as any));
    const [first, second, third] = drivers.map((driver) => driver.createSession(caps));
    await Promise.all([assert.rejects(first, /replaced/), assert.rejects(second, /replaced/), third]);
    sinon.assert.notCalled(starts[0]);
    sinon.assert.notCalled(starts[1]);
    sinon.assert.calledOnce(starts[2]);
  });

  it('lets a replaced startup finish and clean up once before the next driver touches the device', async function () {
    const oldDriver = makeStartingDriver();
    const newDriver = makeStartingDriver();
    const started = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    const contended = Promise.withResolvers<void>();
    const events: string[] = [];
    mockIpc.subscribe(SessionClaimHandler.CONTENDED_TOPIC, 'test').once('message', () => contended.resolve());
    sandbox.stub(oldDriver, 'startUiAutomator2Session').callsFake(async () => {
      started.resolve();
      await finish.promise;
      events.push('old startup finished');
      return {} as any;
    });
    sandbox.stub(oldDriver as any, 'cleanupDeviceSession').callsFake(async () => {
      events.push('old cleanup');
    });
    sandbox.stub(newDriver, 'startUiAutomator2Session').callsFake(async () => {
      events.push('new startup');
      return {} as any;
    });

    const first = assert.rejects(oldDriver.createSession(caps), /replaced by a newer one/);
    await started.promise;
    const second = newDriver.createSession(caps);
    await contended.promise;
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(events, []);
    finish.resolve();
    const [, [sessionId]] = await Promise.all([first, second]);
    assert.equal(sessionId, newDriver.sessionId);
    assert.equal(oldDriver.sessionId, null);
    assert.deepEqual(events, ['old startup finished', 'old cleanup', 'new startup']);
  });

  it('stops waiting for an earlier startup when replaced during the release wait', async function () {
    sandbox.replace(SessionClaimHandler as any, 'RELEASE_WAIT_MS', 500);
    const first = makeDriver({sessionId: 'first'});
    const startup = sessionClaimHandler.beginStartup(first);
    await sessionClaimHandler.registerActiveSession(first);
    const middle = makeStartingDriver();
    const claim = assert.rejects(middle.createSession(caps), /replaced/);
    try {
      await new Promise((resolve) => setTimeout(resolve, 30));
      await mockIpc.publish(SessionClaimHandler.CLAIMED_TOPIC, 'last', {udid: 'device-1', sessionId: 'last'});
      await claim;
      sinon.assert.notCalled(middle.createADB as sinon.SinonStub);
    } finally {
      startup.finish();
    }
  });

  it('rejects a claim if the previous startup has not released the device in time', async function () {
    sandbox.replace(SessionClaimHandler as any, 'RELEASE_WAIT_MS', 25);
    const oldDriver = makeDriver({sessionId: 'old-session'});
    const startup = sessionClaimHandler.beginStartup(oldDriver);
    await sessionClaimHandler.registerActiveSession(oldDriver);
    try {
      await assert.rejects(sessionClaimHandler.claimSessionUdid(makeDriver()), /Timed out.*old-session/);
      assert.throws(startup.throwIfReplaced, /replaced/);
      sinon.assert.notCalled(oldDriver.startUnexpectedShutdown as sinon.SinonStub);
    } finally {
      startup.finish();
    }
  });

  it('releases a replaced waiter while the latest claimant still waits for the original teardown', async function () {
    sandbox.replace(SessionClaimHandler as any, 'RELEASE_WAIT_MS', 500);
    const done = Promise.withResolvers<void>();
    const teardown = sessionClaimHandler.trackTeardown(makeDriver({sessionId: 'first'}), () => done.promise);
    const middle = makeStartingDriver();
    const last = makeStartingDriver();
    sandbox.stub(last, 'startUiAutomator2Session').resolves({} as any);
    const waitForTeardown = (driver: AndroidUiautomator2Driver) => {
      const waiting = Promise.withResolvers<void>();
      sandbox
        .stub(driver.log, 'debug')
        .withArgs(sinon.match(/to finish quitting/))
        .callsFake(() => waiting.resolve());
      return waiting.promise;
    };
    const middleWaiting = waitForTeardown(middle);
    const lastWaiting = waitForTeardown(last);
    const replaced = assert.rejects(middle.createSession(caps), /replaced by a newer one/);
    await middleWaiting;
    const latest = last.createSession(caps);
    try {
      await replaced;
      await lastWaiting;
      sinon.assert.notCalled(middle.createADB as sinon.SinonStub);
      sinon.assert.notCalled(last.createADB as sinon.SinonStub);
    } finally {
      done.resolve();
      await teardown;
      await latest;
    }
    sinon.assert.calledOnce(last.createADB as sinon.SinonStub);
  });

  it('rejects a claim when a previous teardown is still pending at the deadline', async function () {
    sandbox.replace(SessionClaimHandler as any, 'RELEASE_WAIT_MS', 25);
    const done = Promise.withResolvers<void>();
    const teardown = sessionClaimHandler.trackTeardown(makeDriver({sessionId: 'old-session'}), () => done.promise);
    try {
      await assert.rejects(sessionClaimHandler.claimSessionUdid(makeDriver()), /Timed out.*finish quitting/);
    } finally {
      done.resolve();
      await teardown;
    }
  });

  it('should terminate an existing session when another session publishes the same udid', async function () {
    const oldDriver = makeDriver({
      sessionId: 'old-session',
      opts: {udid: 'device-1'} as any,
    });
    oldDriver.startUnexpectedShutdown = sandbox.stub().callsFake(async () => {
      sessionClaimHandler.unregisterActiveSession(oldDriver);
    });
    await sessionClaimHandler.registerActiveSession(oldDriver);
    await sessionClaimHandler.claimSessionUdid(oldDriver);

    const newDriver = makeDriver();
    await sessionClaimHandler.registerActiveSession(newDriver);
    await sessionClaimHandler.claimSessionUdid(newDriver);

    assert.strictEqual((oldDriver.startUnexpectedShutdown as sinon.SinonStub).calledOnce, true);
    assert.strictEqual((oldDriver.log.warn as sinon.SinonStub).calledWithMatch(/highly discouraged/), true);
    assert.strictEqual((newDriver.startUnexpectedShutdown as sinon.SinonStub).called, false);
    assert.deepStrictEqual(mockIpc.getMessage(SessionClaimHandler.RELEASED_TOPIC)?.data, {
      udid: 'device-1',
      sessionId: 'old-session',
    });
    assert.strictEqual(
      (newDriver.log.debug as sinon.SinonStub).calledWithMatch(/Received release confirmation from 1 session for udid/),
      true,
    );
  });

  it('should not wait for release confirmation when no session contends for the udid', async function () {
    const newDriver = makeDriver();
    const startMs = Date.now();

    await sessionClaimHandler.registerActiveSession(newDriver);
    await sessionClaimHandler.claimSessionUdid(newDriver);

    assert.ok(Date.now() - startMs < 200);
  });

  it('should wait for all contending sessions to release the udid', async function () {
    const oldDrivers = await Promise.all(
      ['old-session-1', 'old-session-2'].map(async (sessionId) => {
        const oldDriver = makeDriver({
          sessionId,
          opts: {udid: 'device-1'} as any,
        });
        oldDriver.startUnexpectedShutdown = sandbox.stub().callsFake(async () => {
          sessionClaimHandler.unregisterActiveSession(oldDriver);
        });
        await sessionClaimHandler.registerActiveSession(oldDriver);
        return oldDriver;
      }),
    );

    const newDriver = makeDriver({sessionId: 'new-session'});
    await sessionClaimHandler.registerActiveSession(newDriver);
    await sessionClaimHandler.claimSessionUdid(newDriver);

    for (const oldDriver of oldDrivers) {
      assert.strictEqual((oldDriver.startUnexpectedShutdown as sinon.SinonStub).calledOnce, true);
    }
    assert.strictEqual(
      (newDriver.log.debug as sinon.SinonStub).calledWithMatch(
        /Received release confirmation from 2 sessions for udid/,
      ),
      true,
    );
  });

  it('should publish a contended message before terminating an obsolete session', async function () {
    const callOrder: string[] = [];
    const publish = sandbox.spy(mockIpc, 'publish');
    const oldDriver = makeDriver({
      sessionId: 'old-session',
      opts: {udid: 'device-1'} as any,
    });
    oldDriver.startUnexpectedShutdown = sandbox.stub().callsFake(async () => {
      callOrder.push('startUnexpectedShutdown');
      sessionClaimHandler.unregisterActiveSession(oldDriver);
    });
    await sessionClaimHandler.registerActiveSession(oldDriver);

    const newDriver = makeDriver();
    await sessionClaimHandler.registerActiveSession(newDriver);
    await sessionClaimHandler.claimSessionUdid(newDriver);

    const contendedCallIndex = publish
      .getCalls()
      .findIndex((call: sinon.SinonSpyCall) => call.args[0] === SessionClaimHandler.CONTENDED_TOPIC);
    assert.ok(contendedCallIndex > -1);
    assert.deepStrictEqual(callOrder, ['startUnexpectedShutdown']);
    assert.ok(
      contendedCallIndex <
        publish.getCalls().findIndex((call: sinon.SinonSpyCall) => call.args[0] === SessionClaimHandler.RELEASED_TOPIC),
    );
  });

  it('should publish the session udid on the shared driver IPC topic', async function () {
    const publish = sandbox.spy(mockIpc, 'publish');
    const newDriver = makeDriver();

    await sessionClaimHandler.registerActiveSession(newDriver);
    publish.resetHistory();
    await sessionClaimHandler.claimSessionUdid(newDriver);

    assert.deepStrictEqual(publish.firstCall.args, [
      SessionClaimHandler.CLAIMED_TOPIC,
      node.getObjectId(newDriver),
      {
        udid: 'device-1',
        sessionId: 'new-session',
      },
    ]);
  });

  it('should wait for a session on the same device that is still quitting', async function () {
    const events: string[] = [];
    const oldDriver = makeDriver({sessionId: 'old-session', opts: {udid: 'DEVICE-1'} as any});
    const teardown = sessionClaimHandler.trackTeardown(oldDriver, async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      events.push('old-quit');
    });

    const newDriver = makeDriver();
    await sessionClaimHandler.registerActiveSession(newDriver);
    await sessionClaimHandler.claimSessionUdid(newDriver);
    events.push('claimed');
    await teardown;

    assert.deepStrictEqual(events, ['old-quit', 'claimed']);
  });

  it('should not wait for a session quitting on another device', async function () {
    const otherDriver = makeDriver({sessionId: 'other-session', opts: {udid: 'device-2'} as any});
    let finishTeardown!: () => void;
    const teardown = sessionClaimHandler.trackTeardown(
      otherDriver,
      () => new Promise<void>((resolve) => (finishTeardown = resolve)),
    );

    const newDriver = makeDriver();
    await sessionClaimHandler.registerActiveSession(newDriver);
    await sessionClaimHandler.claimSessionUdid(newDriver);
    finishTeardown();
    await teardown;
  });

  it('should ignore udid publications from the same session', async function () {
    const driver = makeDriver({sessionId: 'session-1'});
    await sessionClaimHandler.registerActiveSession(driver);
    await sessionClaimHandler.claimSessionUdid(driver);

    assert.strictEqual((driver.startUnexpectedShutdown as sinon.SinonStub).called, false);
  });

  it('should unregister IPC subscriptions on session cleanup', async function () {
    const driver = makeDriver({sessionId: 'session-1'});
    await sessionClaimHandler.registerActiveSession(driver);
    assert.strictEqual(mockIpc.subscriptions.length, 1);
    assert.strictEqual(mockIpc.subscriptions[0].isActive, true);

    sessionClaimHandler.unregisterActiveSession(driver);
    assert.strictEqual(mockIpc.subscriptions[0].isActive, false);
  });

  it('should unsubscribe contention listeners when claim publication fails', async function () {
    sandbox.stub(mockIpc, 'publish').rejects(new Error('publish failed'));
    const newDriver = makeDriver();

    await sessionClaimHandler.registerActiveSession(newDriver);
    const activeSubscriptionsBeforeClaim = mockIpc.subscriptions.filter((subscription) => subscription.isActive).length;

    await assert.rejects(sessionClaimHandler.claimSessionUdid(newDriver), /publish failed/);

    assert.strictEqual(
      mockIpc.subscriptions.filter((subscription) => subscription.isActive).length,
      activeSubscriptionsBeforeClaim,
    );
  });
});
