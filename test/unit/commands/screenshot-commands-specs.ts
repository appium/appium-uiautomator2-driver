import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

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
      sinon.stub(driver, 'getScreenshot').resolves(png.toString('base64'));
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
