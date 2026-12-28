// oxlint-disable import/no-duplicates -- see the bare imports below
import type {DefaultCreateSessionResult, ExternalDriver, InitialOpts, RouteMatcher, StringRecord} from '@appium/types';
import {DEFAULT_ADB_PORT, type ADB} from 'appium-adb';
import {AndroidDriver, utils} from 'appium-android-driver';
import {BaseDriver, DeviceSettings, errors} from 'appium/driver.js';
import {util} from 'appium/support.js';
import {retry} from 'asyncbox';

import {bidiEventMap} from './bidi-event-map.js';
import {
  mobileGetActionHistory,
  mobileScheduleAction,
  mobileUnscheduleAction,
  performActions,
  releaseActions,
} from './commands/actions.js';
import {
  getAlertText,
  mobileAcceptAlert,
  mobileDismissAlert,
  postAcceptAlert,
  postDismissAlert,
} from './commands/alert.js';
import {mobileInstallMultipleApks} from './commands/app-management.js';
import {checkAppPresent, ensureAppStarts, initAUT, prepareSessionApp} from './commands/aut.js';
import {mobileGetBatteryInfo} from './commands/battery.js';
import {getClipboard, setClipboard} from './commands/clipboard.js';
import {
  active,
  getAttribute,
  elementEnabled,
  elementDisplayed,
  elementSelected,
  getName,
  getLocation,
  getSize,
  getElementRect,
  getElementScreenshot,
  getText,
  setValueImmediate,
  doSetElementValue,
  click,
  clear,
  mobileReplaceElementValue,
} from './commands/element.js';
import {doFindElementOrEls} from './commands/find.js';
import {
  mobileClickGesture,
  mobileDoubleClickGesture,
  mobileDragGesture,
  mobileFlingGesture,
  mobileLongClickGesture,
  mobilePinchCloseGesture,
  mobilePinchOpenGesture,
  mobileScroll,
  mobileScrollBackTo,
  mobileScrollGesture,
  mobileSwipeGesture,
} from './commands/gestures.js';
import {pressKeyCode, longPressKeyCode, mobilePressKey, mobileType, doSendKeys, keyevent} from './commands/keyboard.js';
import {
  getPageSource,
  getOrientation,
  setOrientation,
  getRotation,
  setRotation,
  openNotifications,
  suspendChromedriverProxy,
  mobileGetDeviceInfo,
  mobileGetDeclaredOrientation,
  mobileResetAccessibilityCache,
  mobileShake,
} from './commands/misc.js';
import {setUrl, mobileDeepLink, back} from './commands/navigation.js';
import {
  mobileScreenshots,
  mobileViewportScreenshot,
  getScreenshot,
  getViewportScreenshot,
} from './commands/screenshot.js';
import {
  enrichWebviewsMappingWithRects,
  getStatusBarHeight,
  getDevicePixelRatio,
  getDisplayDensity,
  getViewPortRect,
  getWindowRect,
  getWindowSize,
  mobileViewPortRect,
  mobileViewportElementRect,
} from './commands/viewport.js';
import {mobileListWindows, mobileListDisplays} from './commands/windows.js';
import UIAUTOMATOR2_CONSTRAINTS, {type Uiautomator2Constraints} from './constraints.js';
import {executeMethodMap} from './execute-method-map.js';
import {newMethodMap} from './method-map.js';
import {sessionClaimHandler} from './session-claim/session-claim-handler.js';
import {runSessionStartup} from './session-claim/session-startup.js';
import type {
  Uiautomator2Settings,
  Uiautomator2DeviceDetails,
  Uiautomator2DriverCaps,
  Uiautomator2DriverOpts,
  Uiautomator2StartSessionOpts,
  W3CUiautomator2DriverCaps,
} from './types.js';
import type {UiAutomator2Server} from './uiautomator2-server/core.js';
import {
  allocateMjpegServerPort,
  allocateSystemPort,
  initServer,
  performExecution,
  performPostExecSetup,
  performPreExecSetup,
  releaseMjpegServerPort,
  releaseSystemPort,
  requireServer,
  startSession,
} from './uiautomator2-server/session.js';
import {assignDefaults, MJpegStream} from './utils/index.js';
// Bare imports keep the `declare module` augmentations in the emitted `.d.ts` import graph
import './commands/actions.js';
import './commands/alert.js';
import './commands/app-management.js';
import './commands/aut.js';
import './commands/battery.js';
import './commands/clipboard.js';
import './commands/element.js';
import './commands/gestures.js';
import './commands/keyboard.js';
import './commands/misc.js';
import './commands/navigation.js';
import './commands/screenshot.js';
import './commands/viewport.js';
import './commands/windows.js';
import './uiautomator2-server/session.js';
// oxlint-enable import/no-duplicates

// NO_PROXY contains the paths that we never want to proxy to UiAutomator2 server.
// TODO:  Add the list of paths that we never want to proxy to UiAutomator2 server.
// TODO: Need to segregate the paths better way using regular expressions wherever applicable.
// (Not segregating right away because more paths to be added in the NO_PROXY list)
const NO_PROXY: RouteMatcher[] = [
  ['DELETE', new RegExp('^/session/[^/]+/actions')],
  ['GET', new RegExp('^/session/(?!.*/)')],
  ['GET', new RegExp('^/session/[^/]+/alert_[^/]+')],
  ['GET', new RegExp('^/session/[^/]+/alert/[^/]+')],
  ['GET', new RegExp('^/session/[^/]+/appium/[^/]+/current_activity')],
  ['GET', new RegExp('^/session/[^/]+/appium/[^/]+/current_package')],
  ['GET', new RegExp('^/session/[^/]+/appium/app/[^/]+')],
  ['GET', new RegExp('^/session/[^/]+/appium/capabilities')],
  ['GET', new RegExp('^/session/[^/]+/appium/commands')],
  ['GET', new RegExp('^/session/[^/]+/appium/context')],
  ['GET', new RegExp('^/session/[^/]+/appium/contexts')],
  ['GET', new RegExp('^/session/[^/]+/appium/device/[^/]+')],
  ['GET', new RegExp('^/session/[^/]+/appium/extensions')],
  ['GET', new RegExp('^/session/[^/]+/appium/settings')],
  ['GET', new RegExp('^/session/[^/]+/context')],
  ['GET', new RegExp('^/session/[^/]+/contexts')],
  ['GET', new RegExp('^/session/[^/]+/element/[^/]+/attribute')],
  ['GET', new RegExp('^/session/[^/]+/element/[^/]+/displayed')],
  ['GET', new RegExp('^/session/[^/]+/element/[^/]+/enabled')],
  ['GET', new RegExp('^/session/[^/]+/element/[^/]+/location_in_view')],
  ['GET', new RegExp('^/session/[^/]+/element/[^/]+/name')],
  ['GET', new RegExp('^/session/[^/]+/element/[^/]+/screenshot')],
  ['GET', new RegExp('^/session/[^/]+/element/[^/]+/selected')],
  ['GET', new RegExp('^/session/[^/]+/ime/[^/]+')],
  ['GET', new RegExp('^/session/[^/]+/location')],
  ['GET', new RegExp('^/session/[^/]+/network_connection')],
  ['GET', new RegExp('^/session/[^/]+/screenshot')],
  ['GET', new RegExp('^/session/[^/]+/timeouts')],
  ['GET', new RegExp('^/session/[^/]+/url')],
  ['POST', new RegExp('^/session/[^/]+/[^/]+_alert$')],
  ['POST', new RegExp('^/session/[^/]+/actions')],
  ['POST', new RegExp('^/session/[^/]+/alert/[^/]+')],
  ['POST', new RegExp('^/session/[^/]+/app/[^/]')],
  ['POST', new RegExp('^/session/[^/]+/appium/[^/]+/start_activity')],
  ['POST', new RegExp('^/session/[^/]+/appium/app/[^/]+')],
  ['POST', new RegExp('^/session/[^/]+/appium/compare_images')],
  ['POST', new RegExp('^/session/[^/]+/appium/context')],
  ['POST', new RegExp('^/session/[^/]+/appium/device/(?!set_clipboard)[^/]+')],
  ['POST', new RegExp('^/session/[^/]+/appium/element/[^/]+/replace_value')],
  ['POST', new RegExp('^/session/[^/]+/appium/element/[^/]+/value')],
  ['POST', new RegExp('^/session/[^/]+/appium/getPerformanceData')],
  ['POST', new RegExp('^/session/[^/]+/appium/performanceData/types')],
  ['POST', new RegExp('^/session/[^/]+/appium/settings')],
  ['POST', new RegExp('^/session/[^/]+/appium/execute_driver')],
  ['POST', new RegExp('^/session/[^/]+/appium/start_recording_screen')],
  ['POST', new RegExp('^/session/[^/]+/appium/stop_recording_screen')],
  ['POST', new RegExp('^/session/[^/]+/appium/.*event')],
  ['POST', new RegExp('^/session/[^/]+/context')],
  ['POST', new RegExp('^/session/[^/]+/element')],
  ['POST', new RegExp('^/session/[^/]+/ime/[^/]+')],
  ['POST', new RegExp('^/session/[^/]+/keys')],
  ['POST', new RegExp('^/session/[^/]+/location')],
  ['POST', new RegExp('^/session/[^/]+/network_connection')],
  ['POST', new RegExp('^/session/[^/]+/timeouts')],
  ['POST', new RegExp('^/session/[^/]+/url')],

  // MJSONWP commands
  ['GET', new RegExp('^/session/[^/]+/log/types')],
  ['POST', new RegExp('^/session/[^/]+/execute')],
  ['POST', new RegExp('^/session/[^/]+/execute_async')],
  ['POST', new RegExp('^/session/[^/]+/log')],
  // W3C commands
  // For Selenium v4 (W3C does not have this route)
  ['GET', new RegExp('^/session/[^/]+/se/log/types')],
  ['GET', new RegExp('^/session/[^/]+/window/rect')],
  ['POST', new RegExp('^/session/[^/]+/execute/async')],
  ['POST', new RegExp('^/session/[^/]+/execute/sync')],
  // For Selenium v4 (W3C does not have this route)
  ['POST', new RegExp('^/session/[^/]+/se/log')],
];

// This is a set of methods and paths that we never want to proxy to Chromedriver.
const CHROME_NO_PROXY: RouteMatcher[] = [
  ['GET', new RegExp('^/session/[^/]+/appium')],
  ['GET', new RegExp('^/session/[^/]+/context')],
  ['GET', new RegExp('^/session/[^/]+/element/[^/]+/rect')],
  ['GET', new RegExp('^/session/[^/]+/ime/[^/]+')],
  ['GET', new RegExp('^/session/[^/]+/orientation')],
  ['GET', new RegExp('^/session/[^/]+/rotation')],
  ['POST', new RegExp('^/session/[^/]+/appium')],
  ['POST', new RegExp('^/session/[^/]+/context')],
  ['POST', new RegExp('^/session/[^/]+/ime/[^/]+')],
  ['POST', new RegExp('^/session/[^/]+/orientation')],
  ['POST', new RegExp('^/session/[^/]+/rotation')],

  // this is needed to make the mobile: commands working in web context
  ['POST', new RegExp('^/session/[^/]+/execute$')],
  ['POST', new RegExp('^/session/[^/]+/execute/sync')],

  // MJSONWP commands
  ['GET', new RegExp('^/session/[^/]+/log/types$')],
  ['POST', new RegExp('^/session/[^/]+/log$')],
  // W3C commands
  // For Selenium v4 (W3C does not have this route)
  ['GET', new RegExp('^/session/[^/]+/se/log/types$')],
  // For Selenium v4 (W3C does not have this route)
  ['POST', new RegExp('^/session/[^/]+/se/log$')],
];

class AndroidUiautomator2Driver
  extends AndroidDriver<Uiautomator2Constraints>
  implements ExternalDriver<Uiautomator2Constraints, string, StringRecord>
{
  static override newMethodMap = newMethodMap;
  static override newBidiEvents = bidiEventMap;
  static override executeMethodMap = executeMethodMap;

  uiautomator2!: UiAutomator2Server;

  systemPort: number | undefined;

  mjpegServerPort: number | undefined;

  _originalIme: string | null;

  _wasAccessibilityEventsServiceEnabled: boolean;

  _uiScrollableWarningShown: boolean;

  mjpegStream?: MJpegStream;

  override caps: Uiautomator2DriverCaps;

  override opts: Uiautomator2DriverOpts;

  override desiredCapConstraints: Uiautomator2Constraints;

  /** Aborted when the session is deleted before `createSession` has finished */
  private sessionStartup?: AbortController;

  private sessionTeardown?: Promise<void>;

  constructor(opts: InitialOpts = {} as InitialOpts, shouldValidateCaps = true) {
    // `shell` overwrites adb.shell, so remove
    // @ts-expect-error FIXME: what is this?
    delete opts.shell;

    super(opts, shouldValidateCaps);

    this.locatorStrategies = [
      'xpath',
      'id',
      'class name',
      'accessibility id',
      'css selector',
      '-android uiautomator',
      '-android class chain',
      '-android predicate string',
    ];
    this.desiredCapConstraints = structuredClone(UIAUTOMATOR2_CONSTRAINTS);
    this.jwpProxyActive = false;
    this.jwpProxyAvoid = NO_PROXY;
    this._originalIme = null;
    this._wasAccessibilityEventsServiceEnabled = false;
    this._uiScrollableWarningShown = false;

    this.settings = new DeviceSettings(
      {ignoreUnimportantViews: false, allowInvisibleElements: false},
      this.onSettingsUpdate.bind(this),
    );
    // handle webview mechanics from AndroidDriver
    this.sessionChromedrivers = {};

    this.caps = {} as Uiautomator2DriverCaps;
    this.opts = opts as Uiautomator2DriverOpts;
    // memoize functions here, so that they are done on a per-instance basis
    this.getStatusBarHeight = util.memoize(this.getStatusBarHeight);
    this.getDevicePixelRatio = util.memoize(this.getDevicePixelRatio);
  }

  // also return each webview's on-screen rect
  override async mobileGetContexts(waitForWebviewMs?: number) {
    return await enrichWebviewsMappingWithRects(this, await super.mobileGetContexts(waitForWebviewMs));
  }

  override validateDesiredCaps(caps: any): caps is Uiautomator2DriverCaps {
    return super.validateDesiredCaps(caps);
  }

  override async createSession(w3cCapabilities: W3CUiautomator2DriverCaps): Promise<any> {
    const startup = new AbortController();
    this.sessionStartup = startup;
    try {
      const [sessionId, caps] = (await BaseDriver.prototype.createSession.call(
        this,
        w3cCapabilities,
      )) as DefaultCreateSessionResult<Uiautomator2Constraints>;

      const {systemPort, mjpegServerPort} = this.opts;
      if (systemPort && systemPort === mjpegServerPort) {
        throw new Error(
          `appium:systemPort and appium:mjpegServerPort must use different ports. Both were set to ${systemPort}.`,
        );
      }

      const startSessionOpts: Uiautomator2StartSessionOpts = {
        ...caps,
        platform: 'LINUX',
        webStorageEnabled: false,
        takesScreenshot: true,
        javascriptEnabled: true,
        databaseEnabled: false,
        networkConnectionEnabled: true,
        locationContextEnabled: false,
        warnings: {},
        desired: caps,
      };

      const defaultOpts = {
        fullReset: false,
        autoLaunch: true,
        adbPort: DEFAULT_ADB_PORT,
        androidInstallTimeout: 90000,
      };
      assignDefaults(this.opts as Record<string, unknown>, defaultOpts);

      this.opts.adbPort = this.opts.adbPort || DEFAULT_ADB_PORT;
      // get device udid for this session
      const {udid, emPort} = await this.getDeviceInfoFromCaps();
      this.opts.udid = udid;
      // @ts-expect-error do not put random stuff on opts
      this.opts.emPort = emPort;

      await sessionClaimHandler.registerActiveSession(this);
      await sessionClaimHandler.claimSessionUdid(this);
      startup.signal.throwIfAborted();

      // now that we know our java version and device info, we can create our
      // ADB instance
      this.adb = await this.createADB();

      if (this.isChromeSession && this.opts.browserName) {
        this.log.info(`We're going to run a Chrome-based session`);
        const {pkg, activity: defaultActivity} = utils.getChromePkg(this.opts.browserName);
        let activity: string = defaultActivity;
        try {
          activity = await this.adb.resolveLaunchableActivity(pkg);
        } catch (e) {
          this.log.warn(`Using the default ${pkg} activity ${activity}. Original error: ${(e as Error).message}`);
        }
        this.opts.appPackage = this.caps.appPackage = pkg;
        this.opts.appActivity = this.caps.appActivity = activity;
        this.log.info(`Chrome-type package and activity are ${pkg} and ${activity}`);
      }

      await this.prepareSessionApp();
      startup.signal.throwIfAborted();

      const result = await runSessionStartup(
        startup.signal,
        async () => await this.startUiAutomator2Session(startSessionOpts),
      );

      if (this.opts.mjpegScreenshotUrl) {
        this.log.info(`Starting MJPEG stream reading URL: '${this.opts.mjpegScreenshotUrl}'`);
        this.mjpegStream = new MJpegStream(this.opts.mjpegScreenshotUrl);
        await this.mjpegStream.start();
      }
      startup.signal.throwIfAborted();
      return [sessionId, result];
    } catch (e) {
      if (startup.signal.aborted) {
        return await this.finishAbortedStartup(startup.signal, e);
      }
      await this.deleteSession();
      throw e;
    }
  }

  async getDeviceDetails(): Promise<Uiautomator2DeviceDetails> {
    const [
      pixelRatio,
      statBarHeight,
      viewportRect,
      {apiVersion, platformVersion, manufacturer, model, realDisplaySize, displayDensity},
    ] = await Promise.all([
      this.getDevicePixelRatio(),
      this.getStatusBarHeight(),
      this.getViewPortRect(),
      this.mobileGetDeviceInfo(),
    ]);

    return {
      pixelRatio,
      statBarHeight,
      viewportRect,
      deviceApiLevel: Number.parseInt(String(apiVersion), 10),
      platformVersion,
      deviceManufacturer: manufacturer,
      deviceModel: model,
      deviceScreenSize: realDisplaySize,
      deviceScreenDensity: displayDensity,
    };
  }

  override async onIpcInit(): Promise<void> {
    await sessionClaimHandler.registerActiveSession(this);
  }

  override async deleteSession(): Promise<void> {
    // createSession must not go on with a device that a newer session may already use
    this.sessionStartup?.abort(
      new errors.SessionNotCreatedError('The session was deleted before it finished starting'),
    );
    sessionClaimHandler.unregisterActiveSession(this);
    // A new session on the same device waits for the teardown to complete before it starts
    this.sessionTeardown = sessionClaimHandler.trackTeardown(this, async () => await this.teardownSession());
    await this.sessionTeardown;
  }

  async onSettingsUpdate() {
    // intentionally do nothing here, since commands.updateSettings proxies
    // settings to the uiauto2 server already
  }

  override proxyActive(_sessionId: string): boolean {
    // we always have an active proxy to the UiAutomator2 server
    return true;
  }

  override canProxy(_sessionId: string): boolean {
    // we can always proxy to the uiautomator2 server
    return true;
  }

  override getProxyAvoidList(): RouteMatcher[] {
    // we are maintaining two sets of NO_PROXY lists, one for chromedriver(CHROME_NO_PROXY)
    // and one for uiautomator2(NO_PROXY), based on current context will return related NO_PROXY list
    if (util.hasValue(this.chromedriver)) {
      // if the current context is webview(chromedriver), then return CHROME_NO_PROXY list
      this.jwpProxyAvoid = CHROME_NO_PROXY;
    } else {
      this.jwpProxyAvoid = NO_PROXY;
    }
    if (this.opts.nativeWebScreenshot) {
      this.jwpProxyAvoid = [...this.jwpProxyAvoid, ['GET', new RegExp('^/session/[^/]+/screenshot')]];
    }

    return this.jwpProxyAvoid;
  }

  // @ts-expect-error narrower parameter type than the base class override allows
  override async updateSettings(settings: Uiautomator2Settings) {
    await this.settings.update(settings);
    await this.requireUiautomator2().jwproxy.command('/appium/settings', 'POST', {settings});
  }

  override async getSettings(): Promise<StringRecord> {
    const driverSettings = this.settings.getSettings();
    const serverSettings = (await this.requireUiautomator2().jwproxy.command(
      '/appium/settings',
      'GET',
    )) as Partial<Uiautomator2Settings>;
    return {...driverSettings, ...serverSettings};
  }

  requireAdb(): ADB {
    const adb = this.adb;
    if (!adb) {
      throw this.log.errorWithException('ADB must be initialized before this operation');
    }
    return adb;
  }

  private async finishAbortedStartup(signal: AbortSignal, err: unknown): Promise<never> {
    if (err !== signal.reason) {
      this.log.warn(`The startup of the deleted session has failed: ${(err as Error).message}`);
    }
    await this.releaseStartupLeftovers();
    throw signal.reason;
  }

  /**
   * Releases what an aborted startup has created on the host after the teardown.
   * The device is left alone, because a newer session may already use it.
   */
  private async releaseStartupLeftovers(): Promise<void> {
    try {
      await this.sessionTeardown;
    } catch {
      // the failure is reported to the caller of deleteSession()
    }
    this.mjpegStream?.stop();
    if (this._bidiServerLogListener) {
      this.log.unwrap().off('log', this._bidiServerLogListener);
    }
    for (const stopProcess of [
      async () => await this.killChromedrivers(),
      async () => await this.adb?.stopLogcat(),
      async () => await this.uiautomator2?.stopInstrumentationProcess(),
    ]) {
      try {
        await stopProcess();
      } catch (err) {
        this.log.warn(`Unable to stop a process of the deleted session: ${(err as Error).message}`);
      }
    }
    await this.releasePortForwards();
  }

  /** Unlike `stopChromedriverProxies`, does not quit the Chromedriver session, because that stops the browser. */
  private async killChromedrivers(): Promise<void> {
    this.suspendChromedriverProxy();
    // appium-android-driver also takes the prefixed options, like goog:chromeOptions
    const hasCustomDebuggerAddress = Object.entries(this.opts as Record<string, any>).some(
      ([name, value]) => (name === 'chromeOptions' || name.endsWith(':chromeOptions')) && value?.debuggerAddress,
    );
    for (const [context, chromedriver] of Object.entries(this.sessionChromedrivers)) {
      delete this.sessionChromedrivers[context];
      chromedriver.removeAllListeners();
      // appium-chromedriver would log this stop as an unexpected exit
      chromedriver.proc?.removeAllListeners('exit');
      try {
        await chromedriver.proc?.stop('SIGTERM');
        // Chromedriver only removes its port forward when the session is quit.
        // It does not forward a port for an address from the capabilities
        const address = hasCustomDebuggerAddress
          ? undefined
          : this._chromedriverCapsCache.get(context)?.['goog:chromeOptions']?.debuggerAddress;
        const port = /:(\d+)$/.exec(address ?? '')?.[1];
        if (port) {
          await this.adb.removePortForward(port);
        }
      } catch (err) {
        this.log.warn(`Unable to clean up the Chromedriver for context ${context}: ${(err as Error).message}`);
      }
    }
  }

  private async teardownSession(): Promise<void> {
    this.log.debug('Deleting UiAutomator2 session');

    // A proxy driver can be deleted directly while its command timeout is still armed.
    await this.clearNewCommandTimeout();
    const failure = await this.cleanupDeviceSession().catch((error: unknown) => ({error}));

    try {
      await super.deleteSession();
    } catch (err) {
      if (!failure) {
        throw err;
      }
      // Preserve the original device error when both cleanup steps fail.
      this.log.warn(`Parent session cleanup also failed: ${String(err)}`);
    }
    if (failure) {
      throw failure.error;
    }
  }

  private async cleanupDeviceSession(): Promise<void> {
    try {
      await this.stopChromedriverProxies();
    } catch (err) {
      this.log.warn(`Unable to stop ChromeDriver proxies: ${(err as Error).message}`);
    }

    if (this.jwpProxyActive) {
      try {
        await this.uiautomator2.deleteSession();
      } catch (err) {
        this.log.warn(`Unable to proxy deleteSession to UiAutomator2: ${(err as Error).message}`);
      }
      this.jwpProxyActive = false;
    }

    if (this.mjpegStream) {
      this.log.info('Closing MJPEG stream');
      this.mjpegStream.stop();
    }

    if (this.adb) {
      await this.stopRecordingsAndStreams();
      await this.restoreAppState();
      await this.restoreDeviceState();
      await this.releasePortForwards();
      if ((await this.adb.getApiLevel()) >= 28) {
        // Android P
        this.log.info('Restoring hidden api policy to the device default configuration');
        await this.adb.setDefaultHiddenApiPolicy(!!this.opts.ignoreHiddenApiPolicyError);
      }
    }
  }

  private async stopRecordingsAndStreams(): Promise<void> {
    const stopTasks = [
      async () => {
        if (this._screenRecordingProperties) {
          await this.stopRecordingScreen();
        }
      },
      async () => {
        if (await this.mobileIsMediaProjectionRecordingRunning()) {
          await this.mobileStopMediaProjectionRecording();
        }
      },
      async () => {
        if (this._screenStreamingProps) {
          await this.mobileStopScreenStreaming();
        }
      },
    ];
    await Promise.all(
      stopTasks.map((task) =>
        (async () => {
          try {
            await task();
          } catch {}
        })(),
      ),
    );
  }

  private async restoreAppState(): Promise<void> {
    if (!this.opts.appPackage) {
      return;
    }
    if (
      !this.isChromeSession &&
      ((!this.opts.dontStopAppOnReset && !this.opts.noReset) || (this.opts.noReset && this.opts.shouldTerminateApp))
    ) {
      try {
        await this.adb.forceStop(this.opts.appPackage);
      } catch (err) {
        this.log.warn(`Unable to force stop app: ${(err as Error).message}`);
      }
    }
    if (this.opts.fullReset && !this.opts.skipUninstall) {
      this.log.debug(`Capability 'fullReset' set to 'true', Uninstalling '${this.opts.appPackage}'`);
      try {
        await this.adb.uninstallApk(this.opts.appPackage);
      } catch (err) {
        this.log.warn(`Unable to uninstall app: ${(err as Error).message}`);
      }
    }
  }

  private async restoreDeviceState(): Promise<void> {
    // This value can be true if test target device is <= 26
    if (this._wasWindowAnimationDisabled) {
      this.log.info('Restoring window animation state');
      try {
        await this.settingsApp.setAnimationState(true);
      } catch (e) {
        this.log.warn(`Cannot restore the window animation state: ${(e as Error).message}`);
      }
    }
    if (this._wasAccessibilityEventsServiceEnabled) {
      try {
        // The helper keeps a pending toggle restoration after a failure, so a retry may complete it
        await retry(2, async () => await this.settingsApp.setAccessibilityEventsServiceState(false));
        this._wasAccessibilityEventsServiceEnabled = false;
      } catch (e) {
        this.log.warn(`Cannot disable the accessibility events service: ${(e as Error).message}`);
      }
    }
    if (this._originalIme) {
      try {
        await this.adb.setIME(this._originalIme);
      } catch (e) {
        this.log.warn(`Cannot restore the original IME: ${(e as Error).message}`);
      }
    }
  }

  // Also called when session startup fails, possibly before the port forwards are set up
  private async releasePortForwards(): Promise<void> {
    try {
      await this.releaseSystemPort();
    } catch (error) {
      this.log.warn(`Unable to remove system port forward: ${(error as Error).message}`);
    }
    try {
      await this.releaseMjpegServerPort();
    } catch (error) {
      this.log.warn(`Unable to remove MJPEG server port forward: ${(error as Error).message}`);
    }
  }
}

Object.assign(AndroidUiautomator2Driver.prototype, {
  // actions
  mobileGetActionHistory,
  mobileScheduleAction,
  mobileUnscheduleAction,
  performActions,
  releaseActions,

  // alert
  getAlertText,
  mobileAcceptAlert,
  mobileDismissAlert,
  postAcceptAlert,
  postDismissAlert,

  // app-management
  mobileInstallMultipleApks,

  // battery
  mobileGetBatteryInfo,

  // element
  active,
  getAttribute,
  elementEnabled,
  elementDisplayed,
  elementSelected,
  getName,
  getLocation,
  getSize,
  getElementRect,
  getElementScreenshot,
  getText,
  setValueImmediate,
  doSetElementValue,
  click,
  clear,
  mobileReplaceElementValue,

  // find
  doFindElementOrEls,

  // gestures
  mobileClickGesture,
  mobileDoubleClickGesture,
  mobileDragGesture,
  mobileFlingGesture,
  mobileLongClickGesture,
  mobilePinchCloseGesture,
  mobilePinchOpenGesture,
  mobileScroll,
  mobileScrollBackTo,
  mobileScrollGesture,
  mobileSwipeGesture,

  // keyboard
  pressKeyCode,
  longPressKeyCode,
  mobilePressKey,
  mobileType,
  doSendKeys,
  keyevent,

  // misc
  getPageSource,
  getOrientation,
  setOrientation,
  getRotation,
  setRotation,
  openNotifications,
  suspendChromedriverProxy,
  mobileGetDeviceInfo,
  mobileGetDeclaredOrientation,
  mobileResetAccessibilityCache,
  mobileShake,

  // windows
  mobileListWindows,
  mobileListDisplays,

  // clipboard
  getClipboard,
  setClipboard,

  // navigation
  setUrl,
  mobileDeepLink,
  back,

  // screenshot
  mobileScreenshots,
  mobileViewportScreenshot,
  getScreenshot,
  getViewportScreenshot,

  // viewport
  getStatusBarHeight,
  getDevicePixelRatio,
  getDisplayDensity,
  getViewPortRect,
  getWindowRect,
  getWindowSize,
  mobileViewPortRect,
  mobileViewportElementRect,

  // aut
  prepareSessionApp,
  checkAppPresent,
  initAUT,
  ensureAppStarts,

  // uiautomator2-server/session
  allocateSystemPort,
  releaseSystemPort,
  allocateMjpegServerPort,
  releaseMjpegServerPort,
  performSessionPreExecSetup: performPreExecSetup,
  performSessionExecution: performExecution,
  performSessionPostExecSetup: performPostExecSetup,
  startUiAutomator2Session: startSession,
  initUiAutomator2Server: initServer,
  requireUiautomator2: requireServer,
});

export {AndroidUiautomator2Driver};
