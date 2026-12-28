import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {describe, it, beforeEach, afterEach, mock} from 'node:test';

import {ADB} from 'appium-adb';
import {version as serverVersion} from 'appium-uiautomator2-server';
import {logger} from 'appium/support.js';
import axios, {type InternalAxiosRequestConfig} from 'axios';
import sinon from 'sinon';

import {runSessionStartup} from '../../../lib/session-claim/session-startup.js';
import {UiAutomator2Server, INSTRUMENTATION_TARGET} from '../../../lib/uiautomator2-server/core.js';

const log = logger.getLogger('UiAutomator2');
const defaultAdapter = axios.defaults.adapter;

class FakeProcess extends EventEmitter {
  proc = new EventEmitter();
  isRunning = false;
  stop = sinon.stub().callsFake(async () => {
    this.isRunning = false;
  });
  constructor(private readonly exitOnStart: boolean) {
    super();
  }
  async start(): Promise<void> {
    this.isRunning = true;
    if (this.exitOnStart) {
      this.isRunning = false;
      this.emit('exit', 1, null);
    }
  }
}

type AdbStub = Record<string, any>;

describe('UiAutomator2Server', function () {
  let adb: AdbStub;
  let processes: FakeProcess[];
  // Decides for every started process whether it dies right away
  let exitOnStart: (index: number) => boolean;
  let httpRequests: Array<{method: string; url: string}>;
  let sessionsOnServer: Array<{id: string}> | Error;
  let debug: sinon.SinonStub;
  let warn: sinon.SinonStub;
  let error: sinon.SinonStub;

  function createServer(opts: Record<string, any> = {}): UiAutomator2Server {
    return new UiAutomator2Server(log, {
      adb: adb as unknown as ADB,
      host: 'localhost',
      systemPort: 4724,
      disableWindowAnimation: false,
      ...opts,
    });
  }

  /** Lets the pending timers fire and the time go by, so retries do not slow the tests down */
  async function settle<T>(promise: Promise<T>): Promise<T> {
    let done = false;
    promise.finally(() => (done = true)).catch(() => {});
    for (let i = 0; !done && i < 200; i++) {
      await new Promise((resolve) => setImmediate(resolve));
      mock.timers.tick(1000);
    }
    return await promise;
  }

  beforeEach(function () {
    const realAdb = new ADB();
    processes = [];
    exitOnStart = () => false;
    httpRequests = [];
    sessionsOnServer = [];
    adb = {
      APP_INSTALL_STATE: realAdb.APP_INSTALL_STATE,
      createSubProcess: sinon.stub().callsFake(() => {
        const proc = new FakeProcess(exitOnStart(processes.length));
        processes.push(proc);
        return proc;
      }),
      forceStop: sinon.stub().resolves(),
      killProcessesByName: sinon.stub().resolves(),
      processExists: sinon.stub().resolves(false),
      shell: sinon.stub().resolves(`instrumentation:${INSTRUMENTATION_TARGET} (target=x)`),
    };
    axios.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      httpRequests.push({method: (config.method ?? 'get').toLowerCase(), url: String(config.url)});
      if (sessionsOnServer instanceof Error) {
        throw sessionsOnServer;
      }
      return {data: {value: sessionsOnServer}, status: 200, statusText: 'OK', headers: {}, config};
    };
    for (const level of ['info', 'debug', 'warn'] as const) {
      sinon.stub(log, level);
    }
    debug = log.debug as unknown as sinon.SinonStub;
    warn = log.warn as unknown as sinon.SinonStub;
    error = sinon.stub(log, 'error');
    mock.timers.enable({apis: ['setTimeout']});
    let now = 0;
    // waitForCondition measures time with performance.now(), so let it move by a second per call
    sinon.stub(performance, 'now').callsFake(() => (now += 1000));
  });

  afterEach(function () {
    mock.timers.reset();
    axios.defaults.adapter = defaultAdapter;
    sinon.restore();
  });

  describe('constructor', function () {
    for (const key of ['adb', 'host', 'systemPort', 'disableWindowAnimation']) {
      it(`requires the ${key} option`, function () {
        assert.throws(() => createServer({[key]: undefined}), new RegExp(`Option '${key}' is required!`));
      });
    }

    it('passes the base path and the read timeout on to the proxy', function () {
      const server = createServer({basePath: '/wd/hub', readTimeout: 12000});
      assert.equal(server.jwproxy.reqBasePath, '/wd/hub');
      assert.equal(server.jwproxy.timeout, 12000);
      assert.equal(server.jwproxy.server, 'localhost');
      assert.equal(server.jwproxy.port, 4724);
    });

    it('ignores a non-positive read timeout', function () {
      assert.notEqual(createServer({readTimeout: 0}).jwproxy.timeout, 0);
    });
  });

  describe('proxying', function () {
    it('refuses to proxy once the instrumentation process has exited', async function () {
      const server = createServer();
      server.jwproxy.didInstrumentationExit = true;
      await assert.rejects(
        server.proxyCommand('/element', 'POST', {}),
        /'POST \/element' cannot be proxied.*instrumentation process is not running/,
      );
    });
  });

  describe('startSession', function () {
    let server: UiAutomator2Server;
    let command: sinon.SinonStub;

    beforeEach(function () {
      server = createServer();
      command = sinon.stub(server.jwproxy, 'command').resolves({});
    });

    it('starts the instrumentation, waits for the status and creates the session', async function () {
      server = createServer({disableWindowAnimation: true, disableSuppressAccessibilityService: false});
      command = sinon.stub(server.jwproxy, 'command').resolves({});
      await server.startSession({platformName: 'Android'});

      assert.deepEqual(adb.createSubProcess.firstCall.args[0], [
        'shell',
        'am',
        'instrument',
        '-w',
        '--no-window-animation',
        '-e',
        'DISABLE_SUPPRESS_ACCESSIBILITY_SERVICES',
        'false',
        '-e',
        'disableAnalytics',
        'true',
        INSTRUMENTATION_TARGET,
      ]);
      assert.deepEqual(
        command.getCalls().map((c) => [c.args[0], c.args[1]]),
        [
          ['/status', 'GET'],
          ['/session', 'POST'],
        ],
      );
      assert.deepEqual(command.secondCall.args[2], {
        capabilities: {firstMatch: [{platformName: 'Android'}], alwaysMatch: {}},
      });
    });

    it('does not set the optional instrumentation flags by default', async function () {
      await server.startSession({});
      assert.deepEqual(adb.createSubProcess.firstCall.args[0].slice(0, 4), ['shell', 'am', 'instrument', '-w']);
      assert.ok(!adb.createSubProcess.firstCall.args[0].includes('--no-window-animation'));
      assert.ok(!adb.createSubProcess.firstCall.args[0].includes('DISABLE_SUPPRESS_ACCESSIBILITY_SERVICES'));
    });

    it('stops the leftovers of the previous session first', async function () {
      sessionsOnServer = [{id: 'a'}, {id: ''}, {id: 'b'}];
      await server.startSession({skipServerInstallation: true});
      assert.deepEqual(
        httpRequests.map(({method, url}) => `${method} ${url}`),
        [
          'get http://localhost:4724/sessions',
          'delete http://localhost:4724/session/a',
          'delete http://localhost:4724/session/b',
        ],
      );
      sinon.assert.calledWith(adb.forceStop, 'io.appium.uiautomator2.server');
      sinon.assert.calledWith(adb.forceStop, 'io.appium.uiautomator2.server.test');
      sinon.assert.notCalled(adb.killProcessesByName);
    });

    it('goes on if the server of the previous session cannot be reached', async function () {
      sessionsOnServer = new Error('ECONNREFUSED');
      await server.startSession({});
      assert.match(debug.args.map((a) => a[0]).join('\n'), /No obsolete sessions have been detected \(ECONNREFUSED\)/);
      sinon.assert.calledOnce(adb.createSubProcess);
    });

    it('does not fail if the leftover packages cannot be force stopped', async function () {
      adb.forceStop.rejects(new Error('denied'));
      await server.startSession({});
      sinon.assert.calledOnce(adb.createSubProcess);
    });

    it('reports the running version once the server is ready', async function () {
      const status = command.withArgs('/status');
      status.onFirstCall().resolves({ready: false, build: {version: 'pending'}});
      status.onSecondCall().resolves({ready: true, build: {version: serverVersion}});
      await settle(server.startSession({}));
      sinon.assert.calledTwice(status);
      sinon.assert.calledWith(
        log.info as unknown as sinon.SinonStub,
        `Connected to UiAutomator2 server ${serverVersion}`,
      );
      sinon.assert.notCalled(warn);
    });

    const [major, minor, patch] = serverVersion.split('.').map(Number);
    for (const version of [`${major - 1}.0.0`, `${major}.${minor}.${patch + 1}`]) {
      it(`warns about server ${version} without blocking session creation`, async function () {
        command.withArgs('/status').resolves({ready: true, build: {version}});
        await server.startSession({skipServerInstallation: true});
        sinon.assert.calledWith(
          warn,
          `Connected to UiAutomator2 server ${version}, which differs from the bundled version ${serverVersion}`,
        );
        sinon.assert.calledWith(command, '/session', 'POST');
      });
    }

    for (const version of [`${major}.0.0`, `${serverVersion}-alpha.1`, 'unknown']) {
      it(`reports server ${version} without a warning`, async function () {
        command.withArgs('/status').resolves({ready: true, build: {version}});
        await server.startSession({});
        sinon.assert.notCalled(warn);
        sinon.assert.calledWith(log.info as unknown as sinon.SinonStub, `Connected to UiAutomator2 server ${version}`);
      });
    }

    it('skips the next readiness request if instrumentation exits between polls', async function () {
      const status = command.withArgs('/status');
      status.onFirstCall().callsFake(async () => {
        setTimeout(() => processes[0].emit('exit', 1, null), 10);
        return {ready: false};
      });
      status.resolves({ready: true});
      await settle(server.startSession({}));
      assert.equal(processes.length, 2);
      sinon.assert.calledTwice(status);
    });

    it('retries on exit without waiting for a pending status request', async function () {
      const status = command.withArgs('/status');
      const pending = Promise.withResolvers<{ready: boolean}>();
      status.onFirstCall().callsFake(() => {
        setTimeout(() => processes[0].emit('exit', 1, null), 10);
        return pending.promise;
      });
      status.resolves({ready: true});
      await settle(server.startSession({}));
      pending.resolve({ready: false});
      await new Promise((resolve) => setImmediate(resolve));
      mock.timers.tick(1000);
      assert.equal(processes.length, 2);
      sinon.assert.calledTwice(status);
      assert.equal(processes[1].listenerCount('exit'), 1);
    });

    it('stops polling when instrumentation exits during a not-ready response', async function () {
      const status = command.withArgs('/status').callsFake(async () => {
        processes.at(-1)!.emit('exit', 1, null);
        return {ready: false};
      });
      await assert.rejects(settle(server.startSession({})), /cannot be initialized\./);
      sinon.assert.calledTwice(status);
    });

    it('accepts a legacy status without build details', async function () {
      command.withArgs('/status').resolves({ready: true});
      await server.startSession({});
      sinon.assert.notCalled(warn);
      sinon.assert.calledWith(command, '/session', 'POST');
    });

    it('keeps polling the status until the server answers', async function () {
      command.withArgs('/status').onFirstCall().rejects(new Error('down'));
      command.withArgs('/status').onSecondCall().rejects(new Error('down'));
      command.withArgs('/status').resolves({});
      await settle(server.startSession({}));
      assert.equal(command.withArgs('/status').callCount, 3);
      sinon.assert.calledWith(command, '/session', 'POST');
    });

    it('fails with a hint if the server does not answer in time', async function () {
      command.withArgs('/status').rejects(new Error('down'));
      await assert.rejects(
        settle(server.startSession({uiautomator2ServerLaunchTimeout: 3000})),
        /cannot be initialized within 3000ms timeout.*uiautomator2ServerLaunchTimeout/,
      );
      sinon.assert.neverCalledWith(command, '/session', 'POST');
    });

    it('keeps complete lines from both streams on timeout', async function () {
      const status = command.withArgs('/status').rejects(new Error('down'));
      status.onFirstCall().callsFake(async () => {
        processes[0].emit('line-stdout', 'x'.repeat(1000));
        processes[0].emit('line-stdout', 'INSTRUMENTATION_RESULT: shortMsg=Process crashed.');
        processes[0].emit('line-stderr', 'runner failed');
        throw new Error('down');
      });
      await assert.rejects(
        settle(server.startSession({uiautomator2ServerLaunchTimeout: 3000})),
        /Instrumentation output:\n…\nINSTRUMENTATION_RESULT: shortMsg=Process crashed\.\nrunner failed$/,
      );
    });

    it('keeps a complete diagnostic before an oversized dump', async function () {
      command.withArgs('/status').callsFake(async () => {
        const proc = processes.at(-1)!;
        proc.emit('line-stderr', 'Process crashed');
        proc.emit('line-stdout', 'x'.repeat(5000));
        proc.emit('exit', 1, null);
        proc.proc.emit('close');
        throw new Error('down');
      });
      await assert.rejects(settle(server.startSession({})), /Instrumentation output:\nProcess crashed\n…$/);
    });

    it('retains the first exception, nested causes and footer of a repeated trace', async function () {
      const header = 'INSTRUMENTATION_STATUS: stack=java.lang.NoSuchMethodError: missing method';
      const cause = 'Caused by: java.lang.IllegalStateException: bad state';
      const frames = Array.from({length: 30}, (_, i) => '    at org.example.Test.invoke(Test.java:' + i + ')');
      const trace = [header, ...frames, cause, ...frames];
      command.withArgs('/status').callsFake(async () => {
        const proc = processes.at(-1)!;
        for (const line of [...trace, ...trace, 'FAILURES!!!']) {
          proc.emit('line-stdout', line);
        }
        proc.emit('exit', 1, null);
        proc.proc.emit('close');
        throw new Error('down');
      });
      await assert.rejects(settle(server.startSession({})), (err: Error) => {
        const output = err.message.split('Instrumentation output:\n')[1];
        assert.ok(output.startsWith([header, cause, '…'].join('\n')));
        assert.ok(output.endsWith('FAILURES!!!'));
        assert.ok(output.length <= 1024);
        assert.equal(output.split(cause).length, 2);
        return true;
      });
    });

    it('truncates an oversized final line without splitting a surrogate pair', async function () {
      command.withArgs('/status').callsFake(async () => {
        const proc = processes.at(-1)!;
        proc.emit('line-stdout', 'x'.repeat(1022) + '😀end');
        proc.emit('exit', 1, null);
        proc.proc.emit('close');
        throw new Error('down');
      });
      await assert.rejects(settle(server.startSession({})), /Instrumentation output:\nx{1022}…$/);
    });

    it('waits for the child pipes to close before reporting the last exit', async function () {
      exitOnStart = (index) => index === 0;
      command.withArgs('/status').callsFake(async () => {
        const proc = processes.at(-1)!;
        proc.emit('exit', 1, null);
        setTimeout(() => {
          proc.emit('line-stderr', 'late diagnostic');
          proc.proc.emit('close');
        }, 10);
        throw new Error('down');
      });
      await assert.rejects(settle(server.startSession({})), /Instrumentation output:\nlate diagnostic$/);
    });

    it('stops capturing output once startup succeeds', async function () {
      await server.startSession({});
      processes[0].emit('line-stdout', 'after startup');
      assert.equal((server as unknown as {startupOutput: unknown}).startupOutput, null);
    });

    it('only includes output from the final attempt when instrumentation exits', async function () {
      command.withArgs('/status').callsFake(async () => {
        const proc = processes.at(-1)!;
        proc.emit('line-stderr', `failed attempt ${processes.length}`);
        proc.emit('exit', 1, null);
        throw new Error('down');
      });
      await assert.rejects(settle(server.startSession({})), /Instrumentation output:\nfailed attempt 2$/);
    });

    it('restarts the instrumentation once if it dies on startup', async function () {
      exitOnStart = (index) => index === 0;
      await settle(server.startSession({}));
      assert.equal(processes.length, 2);
      // The retry cleans up more thoroughly than the first attempt
      sinon.assert.calledOnceWithExactly(adb.killProcessesByName, 'uiautomator');
      assert.match(warn.firstCall.args[0], /unexpectedly terminated\. Retrying.*#1 of 1/);
      sinon.assert.calledWith(command, '/session', 'POST');
    });

    it('detects an instrumentation that dies while the status is polled', async function () {
      exitOnStart = () => false;
      command.withArgs('/status').callsFake(async () => {
        processes.at(-1)!.emit('exit', 1, null);
        throw new Error('down');
      });
      await assert.rejects(settle(server.startSession({})), /The instrumentation process cannot be initialized\./);
      assert.equal(processes.length, 2);
      sinon.assert.neverCalledWith(command, '/session', 'POST');
    });

    for (const [diagnostic, advice] of [
      [
        'Unable to find instrumentation info for: ComponentInfo{io.appium.uiautomator2.server.test/runner}',
        'pm list instrumentation',
      ],
      ['Unable to find instrumentation target package: io.appium.uiautomator2.server', 'current Android user'],
      [
        'Package io.appium.uiautomator2.server.test does not have a signature matching the target io.appium.uiautomator2.server',
        'same certificate',
      ],
    ] as const) {
      it(`adds a single hint for ${diagnostic}`, async function () {
        command.withArgs('/status').callsFake(async () => {
          const proc = processes.at(-1)!;
          proc.emit('line-stderr', diagnostic);
          proc.emit('line-stdout', diagnostic);
          proc.emit('exit', 1, null);
          throw new Error('down');
        });
        await assert.rejects(settle(server.startSession({})), (err: Error) => {
          assert.equal(err.message.match(/Hint:/g)?.length, 1);
          assert.ok(err.message.includes(advice));
          assert.ok(
            err.message.includes('Uninstall io.appium.uiautomator2.server.test and io.appium.uiautomator2.server'),
          );
          assert.ok(err.message.includes("'appium:skipServerInstallation' set to false"));
          assert.match(err.message, /troubleshooting\/#instrumentation-startup-failures/);
          return true;
        });
      });
    }

    it('adds a hint on timeout even when the process has not exited', async function () {
      command.withArgs('/status').callsFake(async () => {
        processes[0].emit(
          'line-stderr',
          'Unable to find instrumentation target package: io.appium.uiautomator2.server',
        );
        throw new Error('down');
      });
      await assert.rejects(
        settle(server.startSession({uiautomator2ServerLaunchTimeout: 3000})),
        /timeout.*\nHint: .*current Android user/s,
      );
    });

    it('does not carry a hint over to an unrelated failure on retry', async function () {
      command.withArgs('/status').callsFake(async () => {
        const proc = processes.at(-1)!;
        proc.emit(
          'line-stdout',
          processes.length === 1 ? 'Unable to find instrumentation info for: runner' : 'Process crashed',
        );
        proc.emit('exit', 1, null);
        throw new Error('down');
      });
      await assert.rejects(settle(server.startSession({})), (err: Error) => {
        assert.match(err.message, /cannot be initialized/);
        assert.doesNotMatch(err.message, /Hint:/);
        return true;
      });
    });

    it('gives up if the instrumentation keeps dying', async function () {
      exitOnStart = () => true;
      await assert.rejects(settle(server.startSession({})), {
        message:
          'The instrumentation process cannot be initialized. Make sure the application under test does not crash and investigate the logcat output.',
      });
      assert.equal(processes.length, 2);
      sinon.assert.notCalled(command);
    });

    it('does not restart the instrumentation that died because the startup was aborted', async function () {
      const startup = new AbortController();
      command.withArgs('/status').callsFake(async () => {
        startup.abort(new Error('deleted'));
        processes.at(-1)!.emit('exit', null, 'SIGTERM');
        throw new Error('down');
      });
      await assert.rejects(settle(runSessionStartup(startup.signal, () => server.startSession({}))), /deleted/);
      assert.equal(processes.length, 1);
      sinon.assert.notCalled(adb.killProcessesByName);
    });

    it('stops polling the status if the startup is aborted', async function () {
      const startup = new AbortController();
      command.withArgs('/status').callsFake(async () => {
        startup.abort(new Error('deleted'));
        throw new Error('down');
      });
      await assert.rejects(settle(runSessionStartup(startup.signal, () => server.startSession({}))), /deleted/);
      assert.equal(command.withArgs('/status').callCount, 1);
      sinon.assert.neverCalledWith(command, '/session', 'POST');
    });

    it('does not delete the sessions found on the device after the startup is aborted', async function () {
      const startup = new AbortController();
      sessionsOnServer = [{id: 'a'}];
      const adapter = axios.defaults.adapter as (config: InternalAxiosRequestConfig) => Promise<any>;
      axios.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        startup.abort(new Error('deleted'));
        return await adapter(config);
      };
      await assert.rejects(settle(runSessionStartup(startup.signal, () => server.startSession({}))), /deleted/);
      assert.deepEqual(
        httpRequests.map(({method}) => method),
        ['get'],
      );
      sinon.assert.notCalled(adb.forceStop);
      sinon.assert.neverCalledWithMatch(debug, 'No obsolete sessions');
    });

    it('does not stop the server packages if the startup is aborted while the old server terminates', async function () {
      const startup = new AbortController();
      sessionsOnServer = [{id: 'a'}];
      adb.processExists.callsFake(async () => {
        startup.abort(new Error('deleted'));
        return false;
      });
      await assert.rejects(settle(runSessionStartup(startup.signal, () => server.startSession({}))), /deleted/);
      sinon.assert.calledOnce(adb.processExists);
      sinon.assert.notCalled(adb.forceStop);
      assert.equal(processes.length, 0);
    });

    it('does not kill the uiautomator processes if the startup is aborted during the strict cleanup', async function () {
      const startup = new AbortController();
      exitOnStart = () => true;
      adb.forceStop.callsFake(async () => {
        // the first cleanup runs before the instrumentation is started
        if (processes.length) {
          startup.abort(new Error('deleted'));
        }
      });
      await assert.rejects(settle(runSessionStartup(startup.signal, () => server.startSession({}))), /deleted/);
      sinon.assert.notCalled(adb.killProcessesByName);
      assert.equal(processes.length, 1);
    });

    it('does not restart the instrumentation if the startup is aborted before the retry', async function () {
      const startup = new AbortController();
      exitOnStart = () => true;
      adb.killProcessesByName.callsFake(async () => startup.abort(new Error('deleted')));
      await assert.rejects(settle(runSessionStartup(startup.signal, () => server.startSession({}))), /deleted/);
      assert.equal(processes.length, 1);
    });

    it('detaches the listeners of an instrumentation process that has died', async function () {
      exitOnStart = (index) => index === 0;
      await settle(server.startSession({}));
      // The process that died is not running, so it is only detached
      assert.equal(processes[0].listenerCount('exit'), 0);
      assert.equal(processes[0].stop.callCount, 0);
    });
  });

  describe('deleteSession', function () {
    let server: UiAutomator2Server;
    let command: sinon.SinonStub;

    beforeEach(async function () {
      server = createServer();
      command = sinon.stub(server.jwproxy, 'command').resolves({});
      await server.startSession({});
      command.resetHistory();
    });

    it('closes the session, waits for the server to quit and stops everything', async function () {
      await settle(server.deleteSession());
      sinon.assert.calledOnceWithExactly(command, '/', 'DELETE');
      sinon.assert.calledWith(adb.processExists, 'io.appium.uiautomator2.server');
      assert.equal(processes[0].stop.callCount, 1);
      sinon.assert.calledWith(adb.forceStop, 'io.appium.uiautomator2.server');
      sinon.assert.calledWith(adb.forceStop, 'io.appium.uiautomator2.server.test');
    });

    it('carries on if the server does not confirm the deletion', async function () {
      command.rejects(new Error('socket hang up'));
      await settle(server.deleteSession());
      assert.match(warn.firstCall.args[0], /Did not get the confirmation.*socket hang up/);
      assert.equal(processes[0].stop.callCount, 1);
    });

    it('carries on if the instrumentation process cannot be stopped', async function () {
      processes[0].stop.rejects(new Error('stuck'));
      await settle(server.deleteSession());
      assert.match(warn.firstCall.args[0], /Could not stop the instrumentation process.*stuck/);
      sinon.assert.calledWith(adb.forceStop, 'io.appium.uiautomator2.server.test');
    });

    it('ignores a failure to force stop the packages', async function () {
      adb.forceStop.rejects(new Error('denied'));
      await settle(server.deleteSession());
      sinon.assert.notCalled(error);
    });

    it('stops waiting for a server that does not quit and warns about it', async function () {
      adb.processExists.resolves(true);
      await settle(server.deleteSession());
      assert.match(warn.firstCall.args[0], /has not been terminated within 5000ms/);
      assert.equal(processes[0].stop.callCount, 1);
    });

    it('does not wait if the process state cannot be read', async function () {
      adb.processExists.rejects(new Error('adb is gone'));
      await settle(server.deleteSession());
      assert.equal(warn.callCount, 0);
    });
  });

  describe('installServerApk', function () {
    let server: UiAutomator2Server;

    beforeEach(function () {
      server = createServer();
      Object.assign(adb, {
        isAppInstalled: sinon.stub().resolves(true),
        getApplicationInstallState: sinon.stub().resolves(adb.APP_INSTALL_STATE.NEWER_VERSION_INSTALLED),
        uninstallApk: sinon.stub().resolves(true),
        install: sinon.stub().resolves(),
      });
    });

    it('reinstalls the servers with the given timeout if the installed one is newer', async function () {
      await settle(server.installServerApk(777));
      assert.equal(adb.uninstallApk.callCount, 2);
      assert.equal(adb.install.callCount, 2);
      assert.deepEqual(adb.install.firstCall.args[1], {
        noIncremental: true,
        replace: true,
        timeout: 777,
        timeoutCapName: 'uiautomator2ServerInstallTimeout',
      });
    });

    it('does not replace the servers if the startup is aborted while they are being inspected', async function () {
      const startup = new AbortController();
      adb.getApplicationInstallState.callsFake(async () => {
        startup.abort(new Error('deleted'));
        return adb.APP_INSTALL_STATE.NEWER_VERSION_INSTALLED;
      });
      await assert.rejects(settle(runSessionStartup(startup.signal, () => server.installServerApk(777))), /deleted/);
      sinon.assert.notCalled(adb.uninstallApk);
      sinon.assert.notCalled(adb.install);
    });

    it('does not install the servers if the startup is aborted while the old ones are uninstalled', async function () {
      const startup = new AbortController();
      adb.uninstallApk.callsFake(async () => startup.abort(new Error('deleted')));
      await assert.rejects(settle(runSessionStartup(startup.signal, () => server.installServerApk(777))), /deleted/);
      sinon.assert.notCalled(adb.install);
    });

    it('installs even if an old server cannot be uninstalled', async function () {
      adb.uninstallApk.rejects(new Error('not installed for user 0'));
      await settle(server.installServerApk());
      assert.equal(adb.install.callCount, 2);
      assert.match(
        (log.info as unknown as sinon.SinonStub).args.map((a) => a[0]).join('\n'),
        /Cannot uninstall .*not installed for user 0/,
      );
    });

    it('leaves up to date servers alone', async function () {
      adb.getApplicationInstallState.resolves(adb.APP_INSTALL_STATE.SAME_VERSION_INSTALLED);
      await settle(server.installServerApk());
      sinon.assert.notCalled(adb.uninstallApk);
      sinon.assert.notCalled(adb.install);
    });

    it('waits for the instrumentation target to be listed by the package manager', async function () {
      adb.getApplicationInstallState.resolves(adb.APP_INSTALL_STATE.SAME_VERSION_INSTALLED);
      adb.shell.onFirstCall().resolves('Could not access the Package Manager. Is the system running?');
      adb.shell.onSecondCall().resolves('instrumentation:some.other/Runner');
      await settle(server.installServerApk());
      assert.equal(adb.shell.callCount, 3);
      assert.match(debug.args.map((a) => a[0]).join('\n'), /Instrumentation target .* is available/);
      sinon.assert.notCalled(error);
    });

    it('reports the available targets if the instrumentation target never shows up', async function () {
      adb.getApplicationInstallState.resolves(adb.APP_INSTALL_STATE.SAME_VERSION_INSTALLED);
      adb.shell.resolves('instrumentation:some.other/Runner (target=some.other)');
      await settle(server.installServerApk());
      assert.match(error.firstCall.args[0], /Unable to find instrumentation target.*not listed by Package Manager/);
      assert.match(debug.args.map((a) => a[0]).join('\n'), /some\.other\/Runner \(target=some\.other\)/);
    });

    it('reports a package manager that cannot be queried', async function () {
      adb.getApplicationInstallState.resolves(adb.APP_INSTALL_STATE.SAME_VERSION_INSTALLED);
      adb.shell.rejects(new Error('device offline'));
      await settle(server.installServerApk());
      assert.match(error.firstCall.args[0], /device offline/);
    });
  });
});
