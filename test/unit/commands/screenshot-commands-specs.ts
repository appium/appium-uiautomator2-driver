import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import {errors} from 'appium/driver.js';
import sharp from 'sharp';
import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

const DISPLAYS =
  'Display 4619827259835644672 (HWC display 0): port=0 pnpId=GGL displayName="EMU_display_0"\n' +
  'Display 4619827259835644673 (HWC display 1): port=1 pnpId=GGL displayName="External"';

describe('Screenshot commands', function () {
  let driver: AndroidUiautomator2Driver;
  let proxyCommand: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    proxyCommand = sinon.stub().resolves('server-png');
    driver.uiautomator2 = {jwproxy: {command: proxyCommand}} as any;
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('getScreenshot', function () {
    it('should take the screenshot from the server', async function () {
      assert.equal(await driver.getScreenshot(), 'server-png');
      sinon.assert.calledOnceWithExactly(proxyCommand, '/screenshot', 'GET');
    });

    it('should prefer the last frame of the MJPEG stream', async function () {
      driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves('mjpeg-png')} as any;
      assert.equal(await driver.getScreenshot(), 'mjpeg-png');
      sinon.assert.notCalled(proxyCommand);
    });

    it('should fall back to the server if the MJPEG stream has no frames yet', async function () {
      driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves(null)} as any;
      const warn = sinon.stub(driver.log, 'warn');
      assert.equal(await driver.getScreenshot(), 'server-png');
      sinon.assert.calledOnce(warn);
    });

    it('should not use the MJPEG stream if another display is selected', async function () {
      driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves('mjpeg-png')} as any;
      await driver.updateSettings({currentDisplayId: 1} as any);
      assert.equal(await driver.getScreenshot(), 'server-png');
    });

    for (const displayId of [0, -1]) {
      it(`should use the MJPEG stream after the display is set back to ${displayId}`, async function () {
        driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves('mjpeg-png')} as any;
        await driver.updateSettings({currentDisplayId: 1} as any);
        await driver.updateSettings({currentDisplayId: displayId} as any);
        assert.equal(await driver.getScreenshot(), 'mjpeg-png');
      });
    }
  });

  describe('full-page web screenshot', function () {
    // CSS pixels, one image pixel per CSS pixel by default
    let viewport: {clientWidth: number; clientHeight: number; scale?: number; zoom?: number};
    let sendCommand: sinon.SinonStub;
    let content: {width: number; height: number} | undefined;
    let innerWidth: number;
    let pixelRatio: number;
    let commands: string[];
    let restoreError: Error | undefined;
    let tileSize: {width: number; height: number} | undefined;
    let expressions: string[];
    let clips: {x: number; y: number; width: number; height: number; scale?: number}[];

    beforeEach(async function () {
      viewport = {clientWidth: 10, clientHeight: 8};
      innerWidth = 10;
      pixelRatio = 1;
      content = {width: 10, height: 20};
      commands = [];
      restoreError = undefined;
      tileSize = undefined;
      expressions = [];
      clips = [];
      sendCommand = sinon.stub().callsFake(async (_url, _method, {cmd, params}) => {
        commands.push(cmd);
        if (cmd === 'Page.bringToFront') {
          return {};
        }
        if (cmd === 'Runtime.evaluate') {
          expressions.push(params.expression);
          if (restoreError && params.expression.includes('left: 3')) {
            throw restoreError;
          }
          return {result: {value: [3, 7, innerWidth, pixelRatio]}};
        }
        if (cmd === 'Page.getLayoutMetrics') {
          return {cssContentSize: content, cssVisualViewport: viewport};
        }
        const {x, y, width, height, scale} = params.clip;
        clips.push({x, y, width, height, ...(scale === 1 ? {} : {scale})});
        // The red channel holds the column and the green channel holds the row of the tile
        const background = {r: Math.round(x) % 256, g: Math.round(y) % 256, b: 0};
        // Like Chromium before 156: the fraction of the clip size is dropped, then the pixels are rounded
        const density = (scale * pixelRatio) / (viewport.zoom ?? 1);
        const toPixels = (dip: number) => Math.round(Math.trunc(dip) * density);
        const size = tileSize ?? {width: toPixels(width), height: toPixels(height)};
        const png = await sharp({create: {...size, channels: 3, background}})
          .png()
          .toBuffer();
        return {data: png.toString('base64')};
      });
      driver.chromedriver = {sendCommand} as any;
      await driver.settings.update({webScreenshotMode: 'Full-Page'} as any);
    });

    const pixelAt = async (base64: string, x: number, y: number) => {
      const {data, info} = await sharp(Buffer.from(base64, 'base64')).raw().toBuffer({resolveWithObject: true});
      return {
        size: [info.width, info.height],
        rgb: [...data.subarray((y * info.width + x) * info.channels).subarray(0, 3)],
      };
    };

    it('should stitch the tiles of the page', async function () {
      const screenshot = await driver.getScreenshot();
      assert.deepEqual(clips, [
        {x: 0, y: 0, width: 10, height: 8},
        {x: 0, y: 8, width: 10, height: 8},
        {x: 0, y: 16, width: 10, height: 4},
      ]);
      assert.deepEqual(await pixelAt(screenshot, 0, 19), {size: [10, 20], rgb: [0, 16, 0]});
      sinon.assert.notCalled(proxyCommand);
    });

    it('should also tile a page which is wider than the viewport', async function () {
      content = {width: 15, height: 12};
      const screenshot = await driver.getScreenshot();
      assert.equal(clips.length, 4);
      assert.deepEqual(await pixelAt(screenshot, 14, 11), {size: [15, 12], rgb: [10, 8, 0]});
    });

    it('should scale down the tiles of a zoomed out page', async function () {
      // web views report neither the zoom nor the size of the visible area in this case
      innerWidth = 20;
      content = {width: 20, height: 20};
      await driver.getScreenshot();
      assert.deepEqual(clips, [
        {x: 0, y: 0, width: 20, height: 16, scale: 0.5},
        {x: 0, y: 16, width: 20, height: 4, scale: 0.5},
      ]);
    });

    it('should tile a pinched page by the size of the view', async function () {
      viewport = {clientWidth: 5, clientHeight: 4, scale: 2};
      await driver.getScreenshot();
      assert.deepEqual(clips[0], {x: 0, y: 0, width: 10, height: 8});
    });

    it('should request the whole page with a browser page zoom', async function () {
      viewport.zoom = 2;
      pixelRatio = 2;
      content = {width: 10, height: 12};
      await driver.getScreenshot();
      assert.deepEqual(clips, [
        {x: 0, y: 0, width: 20, height: 16},
        {x: 0, y: 16, width: 20, height: 8},
      ]);
    });

    for (const [name, value] of [
      ['window width', 'wide'],
      ['pixel ratio', 0],
    ] as const) {
      it(`should reject an unexpected ${name}`, async function () {
        if (name === 'window width') {
          innerWidth = value as any;
        } else {
          pixelRatio = value as any;
        }
        await assert.rejects(driver.getScreenshot(), /Unexpected window width/);
        assert.equal(clips.length, 0);
      });
    }

    it('should fail if a capture does not match the pixel ratio', async function () {
      content = {width: 10, height: 80};
      tileSize = {width: 6000, height: 6000};
      await assert.rejects(driver.getScreenshot(), /Unexpected pixel ratio/);
      assert.equal(clips.length, 1);
      assert.match(expressions.at(-1)!, /left: 3, top: 7/);
    });

    it('should not accumulate rounding errors of the tiles', async function () {
      // every tile of 642 CSS pixels would be 1685.25 image pixels high
      viewport = {clientWidth: 320, clientHeight: 642};
      innerWidth = 320;
      pixelRatio = 2.625;
      content = {width: 320, height: 4800};
      const screenshot = await driver.getScreenshot();
      const {width, height} = await sharp(Buffer.from(screenshot, 'base64')).metadata();
      assert.deepEqual([width, height], [840, 12600]);
      assert.deepEqual(
        clips.map((clip) => Math.round(clip.y * pixelRatio * 1000) / 1000),
        [0, 1685, 3370, 5055, 6740, 8425, 10110, 11795],
      );
    });

    it('should capture one column if the view is as wide as the page', async function () {
      // 411 CSS pixels are 1078.875 image pixels
      viewport = {clientWidth: 411, clientHeight: 700};
      innerWidth = 411;
      pixelRatio = 2.625;
      content = {width: 411, height: 1400};
      const screenshot = await driver.getScreenshot();
      const {width, height} = await sharp(Buffer.from(screenshot, 'base64')).metadata();
      assert.deepEqual([width, height], [1079, 3675]);
      assert.equal(clips.length, 2);
      assert.ok(clips.every((clip) => Number.isInteger(clip.width) && Number.isInteger(clip.height)));
    });

    it('should reject a pixel ratio which leaves no pixels for a tile', async function () {
      pixelRatio = 0.01;
      await assert.rejects(driver.getScreenshot(), /Unexpected pixel ratio/);
      assert.equal(clips.length, 0);
    });

    it('should return a single tile as is', async function () {
      content = {width: 10, height: 8};
      const screenshot = await driver.getScreenshot();
      const expected = await sharp({create: {width: 10, height: 8, channels: 3, background: '#000'}})
        .png()
        .toBuffer();
      assert.equal(screenshot, expected.toString('base64'));
    });

    it('should activate the page before the capture', async function () {
      await driver.getScreenshot();
      assert.equal(commands[0], 'Page.bringToFront');
    });

    it('should fail early if the image of the page would be too large', async function () {
      pixelRatio = 3;
      content = {width: 400, height: 100000};
      await assert.rejects(driver.getScreenshot(), errors.UnableToCaptureScreen);
      assert.equal(clips.length, 0);
      assert.match(expressions.at(-1)!, /left: 3, top: 7/);
    });

    it('should keep the screenshot if the scroll position cannot be restored', async function () {
      const warn = sinon.stub(driver.log, 'warn');
      restoreError = new Error('gone');
      assert.ok(await driver.getScreenshot());
      sinon.assert.calledOnceWithMatch(warn, /gone/);
    });

    it('should restore the scroll position', async function () {
      await driver.getScreenshot();
      // the left edge of a right-to-left page has a negative position
      assert.match(expressions[1], /left: -10000000, top: 0/);
      assert.match(expressions.at(-1)!, /left: 3, top: 7/);
    });

    it('should restore the scroll position if the capture fails', async function () {
      content = undefined;
      await assert.rejects(driver.getScreenshot(), /not supported by this web view/);
      assert.match(expressions.at(-1)!, /left: 3, top: 7/);
    });

    it('should not be used in the native context', async function () {
      driver.chromedriver = undefined;
      assert.equal(await driver.getScreenshot(), 'server-png');
    });

    it('should not be used with nativeWebScreenshot', async function () {
      driver.opts.nativeWebScreenshot = true;
      assert.equal(await driver.getScreenshot(), 'server-png');
      sinon.assert.notCalled(sendCommand);
    });

    it('should not be used by getViewportScreenshot', async function () {
      sinon.stub(driver, 'getViewPortRect').resolves({left: 0, top: 0, width: 1, height: 1});
      const png = await sharp({create: {width: 2, height: 2, channels: 3, background: '#000'}})
        .png()
        .toBuffer();
      proxyCommand.resolves(png.toString('base64'));
      await driver.getViewportScreenshot();
      sinon.assert.notCalled(sendCommand);
    });
  });

  describe('getViewportScreenshot', function () {
    it('should crop the screenshot to the viewport rectangle', async function () {
      // The red channel holds the column and the green channel holds the row of every pixel
      const width = 20;
      const height = 30;
      const raw = Buffer.alloc(width * height * 3);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          raw.set([x * 10, y * 8, 0], (y * width + x) * 3);
        }
      }
      const png = await sharp(raw, {raw: {width, height, channels: 3}})
        .png()
        .toBuffer();
      proxyCommand.resolves(png.toString('base64'));
      sinon.stub(driver, 'getViewPortRect').resolves({left: 5, top: 10, width: 10, height: 15});

      const cropped = await driver.getViewportScreenshot();

      const {data, info} = await sharp(Buffer.from(cropped, 'base64')).raw().toBuffer({resolveWithObject: true});
      assert.deepEqual([info.width, info.height], [10, 15]);
      assert.deepEqual([...data.subarray(0, 3)], [5 * 10, 10 * 8, 0]);
      assert.deepEqual([...data.subarray(-3)], [14 * 10, 24 * 8, 0]);
    });

    describe('with an MJPEG stream', function () {
      const STATUS_BAR = [255, 0, 0];
      const CONTENT = [0, 0, 255];

      // A screenshot of a screen with a 100px high status bar, scaled the way the server does it
      async function makeScreenshot(scale: number, screenWidth = 1080, screenHeight = 2400): Promise<string> {
        const width = Math.round(screenWidth * scale);
        const height = Math.round(screenHeight * scale);
        const statusBarHeight = Math.round(100 * scale);
        const raw = Buffer.alloc(width * height * 3);
        for (let i = 0; i < width * height; i++) {
          raw.set(i < width * statusBarHeight ? STATUS_BAR : CONTENT, i * 3);
        }
        const png = await sharp(raw, {raw: {width, height, channels: 3}})
          .png()
          .toBuffer();
        return png.toString('base64');
      }

      async function assertStatusBarIsCutOff(cropped: string, expectedSize: number[]): Promise<void> {
        const {data, info} = await sharp(Buffer.from(cropped, 'base64')).raw().toBuffer({resolveWithObject: true});
        assert.deepEqual([info.width, info.height], expectedSize);
        assert.deepEqual([...data.subarray(0, 3)], CONTENT);
      }

      beforeEach(function () {
        proxyCommand.withArgs('/window/current/size').resolves({width: 1080, height: 2400});
        proxyCommand.withArgs('/appium/device/system_bars').resolves({statusBar: 100});
      });

      for (const [scale, expectedSize] of [
        [1, [1080, 2300]],
        [0.5, [540, 1150]],
        [0.33, [356, 759]],
      ] as [number, number[]][]) {
        it(`should cut off the status bar of a frame scaled to ${scale * 100}%`, async function () {
          driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves(await makeScreenshot(scale))} as any;

          await assertStatusBarIsCutOff(await driver.getViewportScreenshot(), expectedSize);
        });
      }

      it('should cut off the status bar of the server screenshot if there are no frames yet', async function () {
        driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves(null)} as any;
        proxyCommand.withArgs('/screenshot', 'GET').resolves(await makeScreenshot(1));

        await assertStatusBarIsCutOff(await driver.getViewportScreenshot(), [1080, 2300]);
      });

      it('should cut off the status bar of the server screenshot if another display is selected', async function () {
        driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves(await makeScreenshot(0.5))} as any;
        proxyCommand.withArgs('/screenshot', 'GET').resolves(await makeScreenshot(1));
        await driver.updateSettings({currentDisplayId: 1} as any);

        await assertStatusBarIsCutOff(await driver.getViewportScreenshot(), [1080, 2300]);
      });

      it('should take only one screenshot if another display is selected', async function () {
        driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves(null)} as any;
        const screenshot = proxyCommand.withArgs('/screenshot', 'GET').resolves(await makeScreenshot(1, 1080, 2600));
        const warn = sinon.stub(driver.log, 'warn');
        await driver.updateSettings({currentDisplayId: 1} as any);

        await assertStatusBarIsCutOff(await driver.getViewportScreenshot(), [1080, 2300]);

        sinon.assert.calledOnce(screenshot);
        sinon.assert.notCalled(warn);
      });

      for (const [description, frameWidth, frameHeight] of [
        ['taken before the screen has been rotated', 1080, 2400],
        ['padded to a square', 2400, 2400],
      ] as [string, number, number][]) {
        it(`should use the server screenshot instead of a frame ${description}`, async function () {
          const frame = await makeScreenshot(0.5, frameWidth, frameHeight);
          driver.mjpegStream = {lastChunkPNGBase64: sinon.stub().resolves(frame)} as any;
          proxyCommand.withArgs('/window/current/size').resolves({width: 2400, height: 1080});
          proxyCommand.withArgs('/screenshot', 'GET').resolves(await makeScreenshot(1, 2400, 1080));
          const warn = sinon.stub(driver.log, 'warn');

          await assertStatusBarIsCutOff(await driver.getViewportScreenshot(), [2400, 980]);

          sinon.assert.calledOnce(warn);
        });
      }
    });

    it('should be what mobile: viewportScreenshot returns', async function () {
      sinon.stub(driver, 'getViewportScreenshot').resolves('cropped');
      assert.equal(await driver.mobileViewportScreenshot(), 'cropped');
    });
  });

  describe('mobileScreenshots', function () {
    let shell: sinon.SinonStub;
    let takeScreenshot: sinon.SinonStub;

    beforeEach(function () {
      shell = sinon.stub().resolves(DISPLAYS);
      takeScreenshot = sinon.stub().callsFake(async (id: string) => Buffer.from(`png-${id}`));
      driver.adb = {shell, takeScreenshot} as any;
    });

    it('should query SurfaceFlinger for the displays', async function () {
      await driver.mobileScreenshots();
      sinon.assert.calledOnceWithExactly(shell, ['dumpsys', 'SurfaceFlinger', '--display-id']);
    });

    it('should capture all displays by default', async function () {
      const result = await driver.mobileScreenshots();
      assert.deepEqual(Object.keys(result), ['4619827259835644672', '4619827259835644673']);
      assert.equal(result['4619827259835644672'].isDefault, true);
      assert.equal(result['4619827259835644672'].payload, Buffer.from('png-4619827259835644672').toString('base64'));
      assert.equal(result['4619827259835644673'].payload, Buffer.from('png-4619827259835644673').toString('base64'));
    });

    it('should treat an empty display id as no filter', async function () {
      assert.equal(Object.keys(await driver.mobileScreenshots('')).length, 2);
    });

    it('should capture only the requested display', async function () {
      const result = await driver.mobileScreenshots(4619827259835644673n as any);
      assert.deepEqual(Object.keys(result), ['4619827259835644673']);
      assert.equal(result['4619827259835644673'].name, 'External');
      sinon.assert.calledOnceWithExactly(takeScreenshot, '4619827259835644673');
    });

    it('should list the known displays if the requested one is unknown', async function () {
      await assert.rejects(driver.mobileScreenshots('42'), /'42' is not known.*4619827259835644672/);
      sinon.assert.notCalled(takeScreenshot);
    });

    it('should fail if no displays can be parsed', async function () {
      shell.resolves('nothing useful');
      await assert.rejects(
        driver.mobileScreenshots(),
        /Cannot determine the information about connected Android displays/,
      );
    });
  });
});
