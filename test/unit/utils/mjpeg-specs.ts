import assert from 'node:assert/strict';
import http, {type Server} from 'node:http';
import {describe, it, before, beforeEach, afterEach} from 'node:test';

import sharp from 'sharp';

import {MJpegStream, MjpegFrameParser} from '../../../lib/utils/mjpeg.js';

function buildMultipartFrame(jpeg: Buffer, contentLength: number = jpeg.length): Buffer {
  const header = `--frame\r\nContent-Type: image/jpeg\r\nContent-Length: ${contentLength}\r\n\r\n`;
  return Buffer.concat([Buffer.from(header), jpeg, Buffer.from('\r\n')]);
}

const CLOSE_DELIMITER = Buffer.from('--frame--\r\n');

/** A fake JPEG of `size` bytes: no byte between its markers is 0xff, so it holds no other marker. */
function buildJpeg(size: number, fill: number): Buffer {
  return Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(size - 4, fill), Buffer.from([0xff, 0xd9])]);
}

/** A fake JPEG whose APP1 segment holds a thumbnail, with its own start- and end-of-image markers. */
function buildJpegWithThumbnail(size: number, fill: number): Buffer {
  const app1 = Buffer.from([0xff, 0xe1, 0x00, 0x08, 0xff, 0xd8, 0x01, 0x02, 0xff, 0xd9]);
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    app1,
    Buffer.alloc(size - 4 - app1.length, fill),
    Buffer.from([0xff, 0xd9]),
  ]);
}

async function writeChunks(parser: MjpegFrameParser, chunks: Buffer[]): Promise<void> {
  for (const chunk of chunks) {
    await new Promise<void>((resolve) => parser.write(chunk, () => resolve()));
  }
}

async function parse(chunks: Buffer[]): Promise<Buffer[]> {
  const parser = new MjpegFrameParser();
  const frames: Buffer[] = [];
  parser.on('data', (frame: Buffer) => frames.push(frame));
  await writeChunks(parser, chunks);
  return frames;
}

describe('MJpegStream', function () {
  let jpeg: Buffer;
  let jpeg2: Buffer;
  let server: Server;
  let serverUrl: string;
  let framesToSend: Buffer[];
  let frameIntervalMs: number;
  let stream: MJpegStream | null;

  before(async function () {
    jpeg = await sharp({
      create: {width: 2, height: 2, channels: 3, background: {r: 255, g: 0, b: 0}},
    })
      .jpeg()
      .toBuffer();
    jpeg2 = await sharp({
      create: {width: 2, height: 2, channels: 3, background: {r: 0, g: 0, b: 255}},
    })
      .jpeg()
      .toBuffer();
  });

  beforeEach(async function () {
    framesToSend = [jpeg];
    frameIntervalMs = 10;
    stream = null;
    server = http.createServer((_req, res) => {
      res.writeHead(200, {'Content-Type': 'multipart/x-mixed-replace; boundary=frame'});
      res.flushHeaders();
      let sent = 0;
      const timer = setInterval(() => {
        if (sent >= framesToSend.length) {
          clearInterval(timer);
          return;
        }
        res.write(buildMultipartFrame(framesToSend[sent]));
        sent++;
      }, frameIntervalMs);
      res.on('close', () => clearInterval(timer));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    serverUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async function () {
    stream?.stop();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('should have no last chunk before start() is called', function () {
    stream = new MJpegStream(serverUrl);
    assert.strictEqual(stream.lastChunkBase64, null);
  });

  it('should capture the first JPEG frame once started', {timeout: 20000}, async function () {
    stream = new MJpegStream(serverUrl);
    await stream.start();
    assert.strictEqual(stream.lastChunkBase64, jpeg.toString('base64'));
  });

  it('should convert the last chunk to a PNG', {timeout: 20000}, async function () {
    stream = new MJpegStream(serverUrl);
    await stream.start();
    const pngBase64 = await stream.lastChunkPNGBase64();
    assert.notStrictEqual(pngBase64, null);
    const png = Buffer.from(pngBase64 as string, 'base64');
    // PNG signature
    assert.strictEqual(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  });

  it('should keep track of newer frames as they arrive', {timeout: 20000}, async function () {
    framesToSend = [jpeg, jpeg2];
    frameIntervalMs = 20;
    stream = new MJpegStream(serverUrl);
    await stream.start();
    assert.strictEqual(stream.lastChunkBase64, jpeg.toString('base64'));
    await new Promise((resolve) => setTimeout(resolve, frameIntervalMs * framesToSend.length + 50));
    assert.strictEqual(stream.lastChunkBase64, jpeg2.toString('base64'));
  });

  it('should clear the last chunk on stop()', {timeout: 20000}, async function () {
    stream = new MJpegStream(serverUrl);
    await stream.start();
    assert.notStrictEqual(stream.lastChunkBase64, null);
    stream.stop();
    assert.strictEqual(stream.lastChunkBase64, null);
  });

  it('should reject if the server cannot be reached', async function () {
    stream = new MJpegStream('http://127.0.0.1:1');
    await assert.rejects(stream.start(200), /Cannot connect to the MJPEG stream/);
  });

  it('should reject if no frame arrives before the timeout', {timeout: 20000}, async function () {
    framesToSend = [];
    stream = new MJpegStream(serverUrl);
    // The server flushes headers immediately, so axios resolves well within the deadline;
    // the rejection comes from MJpegStream's own "no frame yet" guard.
    await assert.rejects(stream.start(300), /never sent any images/);
    // start() must not leak the underlying connection/pipes after failing.
    assert.strictEqual((stream as any).responseStream, null);
  });

  it('should reject quickly if the connection closes before any frame arrives', async function () {
    const closingServer = http.createServer((_req, res) => {
      res.writeHead(200, {'Content-Type': 'multipart/x-mixed-replace; boundary=frame'});
      res.end();
    });
    await new Promise<void>((resolve) => closingServer.listen(0, '127.0.0.1', resolve));
    try {
      const address = closingServer.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      stream = new MJpegStream(`http://127.0.0.1:${port}`);
      const startedAt = Date.now();
      // The server timeout is generous; the rejection must come from the close handler,
      // long before the timeout would otherwise fire.
      await assert.rejects(stream.start(20000), /has been closed/);
      assert.ok(Date.now() - startedAt < 5000);
      assert.strictEqual((stream as any).responseStream, null);
    } finally {
      await new Promise<void>((resolve) => closingServer.close(() => resolve()));
    }
  });

  it('should report HTTP error responses without throwing circular JSON errors', async function () {
    const serverResponses: http.ServerResponse[] = [];
    let resolveClosed: (() => void) | undefined;
    const responseClosed = new Promise<void>((resolve) => {
      resolveClosed = resolve;
    });
    const errorServer = http.createServer((_req, res) => {
      serverResponses.push(res);
      res.once('close', () => resolveClosed?.());
      res.writeHead(503, 'Service Unavailable', {'Content-Type': 'text/plain'});
      res.flushHeaders();
    });
    await new Promise<void>((resolve) => errorServer.listen(0, '127.0.0.1', resolve));
    try {
      const address = errorServer.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      stream = new MJpegStream(`http://127.0.0.1:${port}`);
      await assert.rejects(stream.start(5000), /Cannot connect to the MJPEG stream.*HTTP 503 Service Unavailable/);
      let closeTimeoutId: NodeJS.Timeout | undefined;
      try {
        await Promise.race([
          responseClosed,
          new Promise<never>((_, reject) => {
            closeTimeoutId = setTimeout(
              () => reject(new Error('Expected HTTP error response stream to be closed by client')),
              5000,
            );
          }),
        ]);
      } finally {
        clearTimeout(closeTimeoutId);
      }
    } finally {
      for (const res of serverResponses) {
        res.destroy();
      }
      await new Promise<void>((resolve) => errorServer.close(() => resolve()));
    }
  });

  it('should reject promptly when stop() is called while waiting for the first frame', async function () {
    framesToSend = [];
    stream = new MJpegStream(serverUrl);
    const startedAt = Date.now();
    const startPromise = stream.start(20000);
    setTimeout(() => stream?.stop(), 50);
    await assert.rejects(startPromise, /was stopped before any frame was received/);
    assert.ok(Date.now() - startedAt < 5000);
    assert.strictEqual((stream as any).responseStream, null);
  });

  it('should abort promptly when stop() is called during the initial HTTP connect', async function () {
    const serverResponses: http.ServerResponse[] = [];
    const stalledServer = http.createServer((_req, res) => {
      serverResponses.push(res);
    });
    await new Promise<void>((resolve) => stalledServer.listen(0, '127.0.0.1', resolve));
    try {
      const address = stalledServer.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      stream = new MJpegStream(`http://127.0.0.1:${port}`);
      const startedAt = Date.now();
      const startPromise = stream.start(20000);
      setTimeout(() => stream?.stop(), 50);
      await assert.rejects(startPromise, /was stopped before any frame was received/);
      assert.ok(Date.now() - startedAt < 5000);
      assert.strictEqual((stream as any).responseStream, null);
    } finally {
      for (const res of serverResponses) {
        res.destroy();
      }
      await new Promise<void>((resolve) => stalledServer.close(() => resolve()));
    }
  });

  it('should let a newer start() supersede an in-flight start() without tearing down the new stream', async function () {
    let requestCount = 0;
    const responses: http.ServerResponse[] = [];
    let resolveFirstRequest: (() => void) | undefined;
    const firstRequestReceived = new Promise<void>((resolve) => {
      resolveFirstRequest = resolve;
    });
    const multiServer = http.createServer((_req, res) => {
      requestCount++;
      responses.push(res);
      res.writeHead(200, {'Content-Type': 'multipart/x-mixed-replace; boundary=frame'});
      res.flushHeaders();
      if (requestCount === 1) {
        resolveFirstRequest?.();
      } else if (requestCount === 2) {
        setTimeout(() => {
          if (!res.destroyed) {
            res.write(buildMultipartFrame(jpeg2));
          }
        }, 20);
      }
    });
    await new Promise<void>((resolve) => multiServer.listen(0, '127.0.0.1', resolve));
    try {
      const address = multiServer.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      stream = new MJpegStream(`http://127.0.0.1:${port}`);
      const firstStart = stream.start(20000);
      await firstRequestReceived;
      const secondStart = stream.start(20000);
      await assert.rejects(firstStart, /was stopped before any frame was received/);
      await secondStart;
      assert.strictEqual(stream.lastChunkBase64, jpeg2.toString('base64'));
      assert.notStrictEqual((stream as any).responseStream, null);
    } finally {
      stream?.stop();
      for (const res of responses) {
        res.destroy();
      }
      await new Promise<void>((resolve) => multiServer.close(() => resolve()));
    }
  });
});

describe('MjpegFrameParser', function () {
  let parser: MjpegFrameParser;
  let frames: Buffer[];

  beforeEach(function () {
    parser = new MjpegFrameParser();
    frames = [];
    parser.on('data', (frame: Buffer) => frames.push(frame));
  });

  it('should not leak trailing zero bytes when Content-Length overstates the actual frame size', function (_t, done) {
    // Declares a 10-byte frame, but the actual SOI..EOI span is only 4 bytes, and the next part follows it
    const chunk = Buffer.concat([
      Buffer.from('Content-Length: 10\r\n\r\n'),
      Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
      Buffer.from('\r\n--frame\r\n'),
    ]);
    parser.write(chunk, () => {
      assert.strictEqual(frames.length, 1);
      assert.deepStrictEqual(frames[0], Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
      done();
    });
  });

  it('should not corrupt an already-emitted frame with a later stray SOI chunk lacking Content-Length', function (_t, done) {
    const firstFrame = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    const chunk1 = Buffer.concat([
      Buffer.from('Content-Length: 10\r\n\r\n'),
      firstFrame,
      Buffer.from('\r\n--frame\r\n'),
    ]);
    parser.write(chunk1, () => {
      assert.strictEqual(frames.length, 1);
      const emitted = frames[0];
      // No Content-Length header here on purpose: this must not be appended onto
      // the buffer that was already pushed downstream.
      const strayChunk = Buffer.from([0xff, 0xd8, 0x01, 0x02, 0x03]);
      parser.write(strayChunk, () => {
        assert.strictEqual(frames.length, 1);
        assert.deepStrictEqual(emitted, firstFrame);
        done();
      });
    });
  });

  it('should not truncate the current frame when a later chunk also contains a stray SOI marker after the EOI', function (_t, done) {
    // Frame is split across two writes: the first only carries the SOI (2 of the 4
    // declared bytes), the second completes it with the EOI, followed by unrelated
    // trailing bytes that happen to look like another frame's SOI (no Content-Length
    // alongside them, so they must not be parsed as a new frame).
    const chunk1 = Buffer.concat([Buffer.from('Content-Length: 4\r\n\r\n'), Buffer.from([0xff, 0xd8])]);
    const chunk2 = Buffer.from([0xff, 0xd9, 0xff, 0xd8, 0x01]);
    parser.write(chunk1, () => {
      parser.write(chunk2, () => {
        assert.strictEqual(frames.length, 1);
        assert.deepStrictEqual(frames[0], Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
        done();
      });
    });
  });

  it('should emit every frame of a chunk that holds several frames', async function () {
    const jpegs = [buildJpeg(40, 1), buildJpeg(50, 2), buildJpeg(60, 3)];
    await writeChunks(parser, [Buffer.concat(jpegs.map((jpeg) => buildMultipartFrame(jpeg)))]);
    assert.deepStrictEqual(frames, jpegs);
  });

  describe('wherever the stream is split', function () {
    // A frame with an exact length, one whose length is 5 bytes too large, one with a thumbnail, and
    // one whose length is 2 bytes too large, so that the frame ends inside the separator after it
    const jpegs = [buildJpeg(40, 1), buildJpeg(30, 2), buildJpegWithThumbnail(50, 3), buildJpeg(20, 4)];
    const stream = Buffer.concat([
      buildMultipartFrame(jpegs[0]),
      buildMultipartFrame(jpegs[1], jpegs[1].length + 5),
      buildMultipartFrame(jpegs[2]),
      buildMultipartFrame(jpegs[3], jpegs[3].length + 2),
      Buffer.from('\r\n'),
      CLOSE_DELIMITER,
    ]);

    it('should emit the same frames when the stream is split in two', async function () {
      // Each split point lands in another place: a header, its Content-Length, a marker or a frame
      for (let at = 1; at < stream.length; at++) {
        const frames = await parse([stream.subarray(0, at), stream.subarray(at)]);
        assert.deepStrictEqual(frames, jpegs, `split at byte ${at}`);
      }
    });
    it('should emit the same frames when the stream is split in three', async function () {
      for (let first = 1; first < stream.length - 1; first++) {
        for (let second = first + 1; second < stream.length; second++) {
          const chunks = [stream.subarray(0, first), stream.subarray(first, second), stream.subarray(second)];
          const frames = await parse(chunks);
          assert.deepStrictEqual(frames, jpegs, `split at bytes ${first} and ${second}`);
        }
      }
    });
    it('should emit the same frames when the stream arrives byte by byte', async function () {
      const chunks = Array.from({length: stream.length}, (_, i) => stream.subarray(i, i + 1));
      assert.deepStrictEqual(await parse(chunks), jpegs);
    });
  });

  it('should end a frame at an EOI marker that spans two chunks', async function () {
    // Content-Length overstates the frame, so only the EOI marker can end it
    const next = buildJpeg(20, 7);
    const chunk1 = Buffer.concat([Buffer.from('Content-Length: 10\r\n\r\n'), Buffer.from([0xff, 0xd8, 0x01, 0xff])]);
    const chunk2 = Buffer.concat([Buffer.from([0xd9, 0x0d, 0x0a]), buildMultipartFrame(next)]);
    await writeChunks(parser, [chunk1, chunk2]);
    assert.deepStrictEqual(frames, [Buffer.from([0xff, 0xd8, 0x01, 0xff, 0xd9]), next]);
  });

  it('should not end a frame at the end-of-image marker of an embedded thumbnail', async function () {
    const jpeg = buildJpegWithThumbnail(500, 4);
    await writeChunks(parser, [buildMultipartFrame(jpeg), CLOSE_DELIMITER]);
    assert.deepStrictEqual(frames, [jpeg]);
  });

  it('should not end a frame at an end-of-image marker inside it that two dashes follow', async function () {
    // ff d9 2d 2d inside an APP1 segment: only a delimiter that starts with a line break ends a frame early
    const app1 = Buffer.from([0xff, 0xe1, 0x00, 0x08, 0xff, 0xd8, 0x01, 0x02, 0xff, 0xd9, 0x2d, 0x2d]);
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), app1, Buffer.alloc(200, 5), Buffer.from([0xff, 0xd9])]);
    await writeChunks(parser, [buildMultipartFrame(jpeg), CLOSE_DELIMITER]);
    assert.deepStrictEqual(frames, [jpeg]);
  });

  it('should end a frame whose Content-Length is too large at the separator of the device server', async function () {
    // The device server sends an empty line before the delimiter of the next part
    const jpeg = buildJpeg(30, 6);
    const next = buildJpeg(20, 7);
    const chunk = Buffer.concat([
      Buffer.from(`--frame\r\nContent-Length: ${jpeg.length + 10}\r\n\r\n`),
      jpeg,
      Buffer.from('\r\n\r\n'),
      buildMultipartFrame(next),
    ]);
    await writeChunks(parser, [chunk]);
    assert.deepStrictEqual(frames, [jpeg, next]);
  });

  it('should end a frame after its Content-Length when it has no end-of-image marker', async function () {
    const truncated = buildJpeg(40, 5).subarray(0, 38);
    const next = buildJpeg(20, 6);
    await writeChunks(parser, [Buffer.concat([buildMultipartFrame(truncated), buildMultipartFrame(next)])]);
    assert.deepStrictEqual(frames, [truncated, next]);
  });

  it('should skip a start-of-image marker that has no Content-Length before it', async function () {
    const next = buildJpeg(20, 7);
    const stray = Buffer.concat([Buffer.from('--frame\r\n\r\n'), buildJpeg(20, 8), Buffer.from('\r\n')]);
    await writeChunks(parser, [Buffer.concat([stray, buildMultipartFrame(next)])]);
    assert.deepStrictEqual(frames, [next]);
  });

  it('should skip a part that declares a Content-Length of 0', async function () {
    const next = buildJpeg(20, 9);
    await writeChunks(parser, [Buffer.concat([buildMultipartFrame(buildJpeg(20, 10), 0), buildMultipartFrame(next)])]);
    assert.deepStrictEqual(frames, [next]);
  });

  it('should not take the length from another header whose name ends with Content-Length', async function () {
    const jpeg = buildJpeg(40, 15);
    const header = '--frame\r\nContent-Type: image/jpeg\r\nContent-Length: 40\r\nX-Original-Content-Length: 12\r\n\r\n';
    await writeChunks(parser, [Buffer.concat([Buffer.from(header), jpeg, Buffer.from('\r\n'), CLOSE_DELIMITER])]);
    assert.deepStrictEqual(frames, [jpeg]);
  });

  it('should skip a part whose Content-Length is too large instead of allocating it', async function () {
    const next = buildJpeg(20, 11);
    const chunk = Buffer.concat([
      buildMultipartFrame(buildJpeg(20, 12), 4294967296),
      buildMultipartFrame(buildJpeg(20, 13), 100000000000000),
      buildMultipartFrame(next),
    ]);
    await writeChunks(parser, [chunk]);
    assert.deepStrictEqual(frames, [next]);
  });

  it('should keep the Content-Length when more pending bytes than it keeps arrive before the frame', async function () {
    const jpeg = buildJpeg(40, 14);
    const padding = Buffer.from(`X-Pad: ${'a'.repeat(5000)}\r\n\r\n`);
    await writeChunks(parser, [Buffer.from('--frame\r\nContent-Length: 40\r\n'), padding, jpeg, CLOSE_DELIMITER]);
    assert.deepStrictEqual(frames, [jpeg]);
  });

  it('should not take the length from the end of a header line that the kept bytes cut', async function () {
    const jpeg = buildJpeg(40, 16);
    // The kept 4096 bytes start inside "X-Original-Content-Length: 12", at "Content-Length: 12"
    const cutLine = 'Content-Length: 12\r\n';
    const padding = `X-Pad: ${'a'.repeat(4096 - cutLine.length - 'X-Pad: \r\n'.length)}\r\n`;
    const headers = Buffer.from(`--frame\r\nContent-Length: 40\r\nX-Original-${cutLine}${padding}`);
    await writeChunks(parser, [headers, Buffer.concat([Buffer.from('\r\n'), jpeg, CLOSE_DELIMITER])]);
    assert.deepStrictEqual(frames, [jpeg]);
  });
});
