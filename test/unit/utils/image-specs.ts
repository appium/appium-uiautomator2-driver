import assert from 'node:assert/strict';
import {before, describe, it} from 'node:test';

import sharp from 'sharp';

import {cropBase64Image, getPngSize} from '../../../lib/utils/image.js';

const WIDTH = 6;
const HEIGHT = 5;

// Every pixel gets a unique color derived from its coordinates
function colorAt(x: number, y: number): number[] {
  return [x * 40, y * 50, 255 - x - y * WIDTH];
}

async function decodeRgb(base64Image: string) {
  return await sharp(Buffer.from(base64Image, 'base64')).raw().toBuffer({resolveWithObject: true});
}

describe('utils/image', function () {
  let pngBase64: string;

  before(async function () {
    const raw = Buffer.alloc(WIDTH * HEIGHT * 3);
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        raw.set(colorAt(x, y), (y * WIDTH + x) * 3);
      }
    }
    const png = await sharp(raw, {raw: {width: WIDTH, height: HEIGHT, channels: 3}})
      .png()
      .toBuffer();
    pngBase64 = png.toString('base64');
  });

  describe('getPngSize', function () {
    it('returns the size of a PNG image', function () {
      assert.deepStrictEqual(getPngSize(pngBase64), {width: WIDTH, height: HEIGHT});
    });

    it('rejects anything else', async function () {
      const jpeg = await sharp(Buffer.from(pngBase64, 'base64')).jpeg().toBuffer();
      for (const image of [jpeg.toString('base64'), pngBase64.slice(0, 28), '']) {
        assert.throws(() => getPngSize(image), /not a valid PNG/);
      }
    });
  });

  describe('cropBase64Image', function () {
    it('returns a base64 PNG with exactly the pixels of the requested region', async function () {
      const region = {left: 1, top: 2, width: 4, height: 3};

      const cropped = await cropBase64Image(pngBase64, region);

      assert.strictEqual((await sharp(Buffer.from(cropped, 'base64')).metadata()).format, 'png');
      const {data, info} = await decodeRgb(cropped);
      assert.strictEqual(info.width, region.width);
      assert.strictEqual(info.height, region.height);
      const expected: number[] = [];
      for (let y = region.top; y < region.top + region.height; y++) {
        for (let x = region.left; x < region.left + region.width; x++) {
          expected.push(...colorAt(x, y));
        }
      }
      assert.deepStrictEqual([...data], expected);
    });

    it('keeps the JPEG format of a JPEG screenshot', async function () {
      const jpegBase64 = (await sharp(Buffer.from(pngBase64, 'base64')).jpeg().toBuffer()).toString('base64');
      const region = {left: 1, top: 2, width: 4, height: 3};

      const cropped = await cropBase64Image(jpegBase64, region);

      const metadata = await sharp(Buffer.from(cropped, 'base64')).metadata();
      assert.strictEqual(metadata.format, 'jpeg');
      assert.strictEqual(metadata.width, region.width);
      assert.strictEqual(metadata.height, region.height);
    });
  });
});
