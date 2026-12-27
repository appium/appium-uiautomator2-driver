import type sharp from 'sharp';
import type {Region} from 'sharp';

// The signature is always followed by the IHDR chunk: its length, type, and then the image width and height
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;
const PNG_SIZE_END_OFFSET = 24;

let sharpModule: typeof sharp | null = null;

/**
 * Lazily imports the optional `sharp` dependency.
 *
 * @returns The sharp module for image processing
 */
export async function requireSharp(): Promise<typeof sharp> {
  if (sharpModule) {
    return sharpModule;
  }
  try {
    sharpModule = (await import('sharp')).default;
    return sharpModule;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Cannot load the 'sharp' module needed for image processing. ` +
        `Consider visiting https://sharp.pixelplumbing.com/install for troubleshooting. ` +
        `Original error: ${message}`,
      {cause: err},
    );
  }
}

/**
 * Reads the size of a PNG image from its header, without decoding the image.
 *
 * @param base64Png The string with base64 encoded PNG image
 * @returns The image size in pixels
 */
export function getPngSize(base64Png: string): {width: number; height: number} {
  // every 4 base64 characters hold 3 bytes
  const header = Buffer.from(base64Png.slice(0, (PNG_SIZE_END_OFFSET / 3) * 4), 'base64');
  if (header.length < PNG_SIZE_END_OFFSET || !header.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error('Cannot read the image size, because it is not a valid PNG image');
  }
  return {width: header.readUInt32BE(PNG_WIDTH_OFFSET), height: header.readUInt32BE(PNG_HEIGHT_OFFSET)};
}

/**
 * Crops the image by the given rectangle (base64 string in, base64 string out).
 *
 * @param base64Image The string with base64 encoded image.
 * Supports all image formats natively supported by Sharp library.
 * @param region The selected region of the image
 * @returns base64 encoded string of the cropped image
 */
export async function cropBase64Image(base64Image: string, region: Region): Promise<string> {
  const sharpInstance = await requireSharp();
  const buf = await sharpInstance(Buffer.from(base64Image, 'base64')).extract(region).toBuffer();
  return buf.toString('base64');
}

/**
 * Stitches PNG images into a single one. Every image is placed right after the previous one, so
 * that rounding of the image sizes leaves no gaps.
 *
 * @param rows Base64 encoded images, row by row. Images of a column have equal widths.
 * @returns base64 encoded PNG string of the stitched image
 */
export async function stitchBase64Images(rows: string[][]): Promise<string> {
  const sharpInstance = await requireSharp();
  const tiles: {input: Buffer; left: number; top: number}[] = [];
  let width = 0;
  let height = 0;
  for (const row of rows) {
    let left = 0;
    for (const image of row) {
      tiles.push({input: Buffer.from(image, 'base64'), left, top: height});
      left += getPngSize(image).width;
    }
    width = Math.max(width, left);
    height += getPngSize(row[0]).height;
  }
  const canvas = sharpInstance({create: {width, height, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}});
  return (await canvas.composite(tiles).png().toBuffer()).toString('base64');
}
