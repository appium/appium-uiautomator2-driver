import {Transform, Writable, type Readable, type TransformCallback, type WritableOptions} from 'node:stream';

import {logger} from 'appium/support.js';
import axios from 'axios';

import {requireSharp} from './image.js';

const log = logger.getLogger('MJPEG');

const DEFAULT_SERVER_TIMEOUT_MS = 10000;
const JPEG_SOI = Buffer.from([0xff, 0xd8]);
const JPEG_EOI = Buffer.from([0xff, 0xd9]);
/**
 * The bytes that start the delimiter of the next part right after a frame. The delimiter starts
 * with a line break, and the device server sends one more line break before it. Two dashes alone
 * are not enough, because they can follow an end-of-image marker inside a frame.
 */
const NEXT_PART_PREFIXES = [Buffer.from('\r\n--'), Buffer.from('\r\n\r\n--')];
const NEXT_PART_LOOKAHEAD = Math.max(...NEXT_PART_PREFIXES.map((prefix) => prefix.length));
// Anchored to the start of a line, so that a header like X-Original-Content-Length does not match
const CONTENT_LENGTH_RE = /^Content-Length:\s*(\d+)/gim;
/** How much of the bytes between two frames to keep while the next frame has not started yet. */
const MAX_PENDING_BYTES = 4096;
/** The largest frame to accept, so that a bogus `Content-Length` cannot exhaust the memory. */
const MAX_FRAME_LENGTH = 64 * 1024 * 1024;

/** What the bytes received so far tell about where the current frame ends. */
type EarlyEnd =
  /** No marker ends the frame early yet. Look for one from `searchFrom` once more bytes arrive. */
  | {kind: 'none'; searchFrom: number}
  /** The frame is full, and only the next chunk tells whether a marker in it ends the frame. */
  | {kind: 'wait'}
  /** A marker that the next part follows ends the frame at `end`, before its declared length. */
  | {kind: 'end'; end: number};

/**
 * Extracts JPEG frames from a multipart MJPEG stream across arbitrary chunk boundaries.
 * Reads Content-Length bytes from each JPEG start marker. If an earlier end marker is
 * followed by a multipart delimiter prefix, emits the shorter frame once that prefix arrives.
 * Skips parts with a missing, zero, or greater-than-64-MiB Content-Length.
 */
export class MjpegFrameParser extends Transform {
  /** The bytes after the last frame that may hold the start of the next part. */
  private pending: Buffer = Buffer.alloc(0);
  /** The `Content-Length` of the next part, kept when its header is dropped from `pending`. */
  private nextLength: number | undefined;
  private frame: Buffer | null = null;
  private bytesWritten = 0;
  /** Where to look for an end-of-image marker that could end the current frame early. */
  private eoiSearchFrom = 0;
  private hasWarnedAboutLength = false;

  /* eslint-disable promise/prefer-await-to-callbacks -- Transform._transform is callback-based */
  override _transform(chunk: Buffer, _encoding: BufferEncoding, callback: TransformCallback): void {
    let rest = this.pending.length ? Buffer.concat([this.pending, chunk]) : chunk;
    this.pending = Buffer.alloc(0);
    while (rest.length) {
      if (this.frame) {
        rest = this.readFrame(rest);
        continue;
      }
      const start = rest.indexOf(JPEG_SOI);
      const length = findContentLength(start < 0 ? rest : rest.subarray(0, start)) ?? this.nextLength;
      if (start < 0) {
        // The headers of the next part, or its start-of-image marker, may continue in the next chunk
        this.nextLength = length;
        this.pending = Buffer.from(rest.subarray(pendingStart(rest)));
        break;
      }
      this.nextLength = undefined;
      if (!length || length > MAX_FRAME_LENGTH) {
        if (length && !this.hasWarnedAboutLength) {
          log.warn(`Skipping MJPEG frames longer than ${MAX_FRAME_LENGTH} bytes. Got Content-Length: ${length}`);
          this.hasWarnedAboutLength = true;
        }
        // A marker without a usable part header before it does not start a frame
        rest = rest.subarray(start + JPEG_SOI.length);
        continue;
      }
      this.frame = Buffer.alloc(length);
      this.eoiSearchFrom = JPEG_SOI.length;
      rest = this.readFrame(rest.subarray(start));
    }
    callback();
  }
  /* eslint-enable promise/prefer-await-to-callbacks */

  /**
   * Copies the bytes of the current frame from the start of `data`, and emits the frame once it is
   * complete. Returns the bytes that follow the frame.
   */
  private readFrame(data: Buffer): Buffer {
    const frame = this.frame as Buffer;
    const copied = data.copy(frame, this.bytesWritten, 0, frame.length - this.bytesWritten);
    this.bytesWritten += copied;
    const after = data.subarray(copied);
    const earlyEnd = this.findEarlyEnd(after);
    switch (earlyEnd.kind) {
      case 'wait':
        // The frame is full, but only the next chunk tells whether its last bytes start the next part
        this.pending = Buffer.from(after);
        return Buffer.alloc(0);
      case 'end': {
        // The bytes after the end-of-image marker belong to the next part
        const next = Buffer.concat([frame.subarray(earlyEnd.end, this.bytesWritten), after]);
        this.emitFrame(earlyEnd.end);
        return next;
      }
      case 'none':
        this.eoiSearchFrom = earlyEnd.searchFrom;
        break;
    }
    if (this.bytesWritten === frame.length) {
      this.emitFrame(frame.length);
    }
    return after;
  }

  /**
   * Tells whether an end-of-image marker that the delimiter of the next part follows ends the
   * current frame before its declared length. `after` holds the bytes after a full frame.
   */
  private findEarlyEnd(after: Buffer): EarlyEnd {
    const frame = this.frame as Buffer;
    const received = frame.subarray(0, this.bytesWritten);
    const isFull = this.bytesWritten === frame.length;
    let eoi = received.indexOf(JPEG_EOI, this.eoiSearchFrom);
    while (eoi > -1) {
      const end = eoi + JPEG_EOI.length;
      if (end === frame.length) {
        // The marker ends the frame at its declared length
        break;
      }
      // A length that is too large by less than the delimiter puts the delimiter partly after the frame
      const tail = Buffer.concat([
        received.subarray(end, end + NEXT_PART_LOOKAHEAD),
        isFull ? after.subarray(0, NEXT_PART_LOOKAHEAD) : Buffer.alloc(0),
      ]);
      const startsNextPart = isNextPartAt(tail, 0);
      if (startsNextPart === undefined) {
        // Look at this marker again once more bytes arrive
        return isFull ? {kind: 'wait'} : {kind: 'none', searchFrom: eoi};
      }
      if (startsNextPart) {
        return {kind: 'end', end};
      }
      eoi = received.indexOf(JPEG_EOI, eoi + 1);
    }
    // A marker can start at the last byte and end in the next chunk
    return {kind: 'none', searchFrom: Math.max(this.eoiSearchFrom, received.length - (JPEG_EOI.length - 1))};
  }

  private emitFrame(length: number): void {
    this.push((this.frame as Buffer).subarray(0, length));
    this.frame = null;
    this.bytesWritten = 0;
  }
}

/**
 * Where to start the bytes to keep of `rest`, which holds no start-of-image marker: at most the last
 * MAX_PENDING_BYTES, from the start of a line, so that the anchored `Content-Length` pattern cannot
 * match the end of a header line whose start is dropped, such as `X-Original-Content-Length`. With
 * no line break among them, only the byte that could start a marker split across chunks is kept.
 */
function pendingStart(rest: Buffer): number {
  const windowStart = rest.length - MAX_PENDING_BYTES;
  if (windowStart <= 0) {
    return 0;
  }
  const lineBreak = rest.indexOf(0x0a, windowStart - 1);
  return lineBreak < 0 ? rest.length - (JPEG_SOI.length - 1) : lineBreak + 1;
}

/**
 * Connects to an MJPEG-over-HTTP stream and keeps track of the last JPEG frame received,
 * so that it can be used as a cheap, low-latency screenshot source.
 */
export class MJpegStream extends Writable {
  readonly errorHandler: (err: Error) => void;
  readonly url: string;
  private updateCount = 0;
  private lastChunk: Buffer | null = null;
  private registerStartSuccess: (() => void) | null = null;
  private registerStartFailure: ((err: Error) => void) | null = null;
  private connectController: AbortController | null = null;
  private responseStream: Readable | null = null;
  private consumer: MjpegFrameParser | null = null;
  private startGeneration = 0;

  /**
   * @param mJpegUrl - URL of the MJPEG-over-HTTP stream
   * @param errorHandler - additional function that will be called in the case of any errors
   * @param options - Options to pass to the Writable constructor
   */
  constructor(mJpegUrl: string, errorHandler: (err: Error) => void = noop, options: WritableOptions = {}) {
    super(options);
    this.errorHandler = errorHandler;
    this.url = mJpegUrl;
    this.clear();
  }

  get lastChunkBase64(): string | null {
    const lastChunk = this.lastChunk;
    return lastChunk && lastChunk.length > 0 ? lastChunk.toString('base64') : null;
  }

  async lastChunkPNG(): Promise<Buffer | null> {
    const chunk = this.lastChunk;
    if (!chunk || chunk.length === 0) {
      return null;
    }
    try {
      const sharp = await requireSharp();
      return await sharp(chunk).png().toBuffer();
    } catch (err: any) {
      log.warn(`Cannot convert MJPEG chunk to PNG: ${err.message}`);
      return null;
    }
  }

  async lastChunkPNGBase64(): Promise<string | null> {
    const png = await this.lastChunkPNG();
    return png ? png.toString('base64') : null;
  }

  clear(): void {
    this.registerStartSuccess = null;
    this.registerStartFailure = null;
    this.connectController = null;
    this.responseStream = null;
    this.consumer = null;
    this.lastChunk = null;
    this.updateCount = 0;
  }

  /**
   * Connects to the MJPEG stream and resolves once the first frame arrives.
   * Any previous in-flight `start()` is superseded and rejected. Calling `stop()`
   * while `start()` is pending also causes `start()` to reject.
   *
   * @param serverTimeout - Maximum time in milliseconds, applied separately to
   *   connecting and to waiting for the first frame.
   * @throws {Error} If connecting fails, the stream closes or times out before the
   *   first frame, or `stop()` / a newer `start()` cancels this startup.
   */
  async start(serverTimeout = DEFAULT_SERVER_TIMEOUT_MS): Promise<void> {
    this.stop();

    const generation = this.startGeneration;
    const responseStream = await this.openResponseStream(serverTimeout, generation);
    if (this.startGeneration !== generation) {
      responseStream.destroy();
      throw this.stoppedError();
    }

    await this.waitForFirstFrame(responseStream, serverTimeout, generation);
  }

  /**
   * Stops the active MJPEG stream and cancels any pending `start()` call, causing
   * that pending `start()` promise to reject.
   */
  stop(): void {
    this.startGeneration++;
    const connectController = this.connectController;
    const registerStartFailure = this.registerStartFailure;
    const consumer = this.consumer;
    const responseStream = this.responseStream;
    this.clear();

    connectController?.abort();
    if (consumer) {
      consumer.unpipe(this);
      consumer.destroy();
    }
    if (responseStream) {
      if (consumer) {
        responseStream.unpipe(consumer);
      }
      responseStream.destroy();
    }
    registerStartFailure?.(this.stoppedError());
  }

  /* eslint-disable promise/prefer-await-to-callbacks -- Writable._write is callback-based */
  override _write(chunk: Buffer | string, _encoding: BufferEncoding, callback: (error?: Error | null) => void): void {
    this.lastChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.updateCount++;
    if (this.registerStartSuccess) {
      this.registerStartSuccess();
      this.registerStartSuccess = null;
      this.registerStartFailure = null;
    }
    callback();
  }
  /* eslint-enable promise/prefer-await-to-callbacks */

  private stoppedError(cause?: unknown): Error {
    return new Error(
      `The MJPEG stream at ${this.url} was stopped before any frame was received`,
      cause === undefined ? undefined : {cause},
    );
  }

  private async openResponseStream(serverTimeout: number, generation: number): Promise<Readable> {
    const url = this.url;
    // Bound only the connect phase with an abort signal; axios's own `timeout` option would
    // otherwise keep ticking for the whole request lifetime and race with the "first frame"
    // watchdog below, since both would share the same deadline.
    const connectController = new AbortController();
    this.connectController = connectController;
    const connectTimeoutId = setTimeout(() => connectController.abort(), serverTimeout);
    try {
      return (
        await axios({
          url,
          responseType: 'stream',
          signal: connectController.signal,
        })
      ).data as Readable;
    } catch (e) {
      destroyErrorResponseStream(e);
      if (this.startGeneration !== generation) {
        throw this.stoppedError(e);
      }
      throw new Error(`Cannot connect to the MJPEG stream at ${url}. Original error: ${formatConnectError(e)}`, {
        cause: e,
      });
    } finally {
      clearTimeout(connectTimeoutId);
      if (this.connectController === connectController) {
        this.connectController = null;
      }
    }
  }

  private async waitForFirstFrame(responseStream: Readable, serverTimeout: number, generation: number): Promise<void> {
    const url = this.url;
    const consumer = new MjpegFrameParser();
    this.consumer = consumer;
    this.responseStream = responseStream;

    const onErr = (err: Error) => {
      if (this.responseStream !== responseStream) {
        return;
      }
      this.lastChunk = null;
      log.error(`Error getting MJPEG screenshot chunk: ${err.message}`);
      this.errorHandler(err);
      this.registerStartFailure?.(err);
    };
    const onClose = () => {
      if (this.responseStream !== responseStream) {
        return;
      }
      log.debug(`The connection to MJPEG server at ${url} has been closed`);
      this.lastChunk = null;
      // No-op if start() has already resolved; only rejects a still-pending start().
      this.registerStartFailure?.(
        new Error(`The connection to the MJPEG stream at ${url} has been closed before any frame was received`),
      );
    };

    let timeoutId: NodeJS.Timeout | undefined;
    const startPromise = new Promise<void>((resolve, reject) => {
      this.registerStartSuccess = resolve;
      this.registerStartFailure = reject;
      timeoutId = setTimeout(
        () => reject(new Error(`Waited ${serverTimeout}ms but the MJPEG server never sent any images`)),
        serverTimeout,
      );
    });

    (responseStream as Readable & {pipe<T extends Writable>(dest: T): T})
      .once('close', onClose)
      .on('error', onErr)
      .pipe(consumer)
      .pipe(this);

    try {
      await startPromise;
    } catch (err) {
      // Do not leak the underlying HTTP connection/pipes if we never reached a usable state,
      // but do not tear down a newer start() that superseded this one.
      if (this.startGeneration === generation) {
        this.stop();
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

function destroyErrorResponseStream(err: unknown): void {
  if (!err || typeof err !== 'object' || !('response' in err)) {
    return;
  }
  const response = (err as {response?: unknown}).response;
  if (!response || typeof response !== 'object' || !('data' in response)) {
    return;
  }
  const data = (response as {data?: unknown}).data;
  if (data && typeof data === 'object' && 'destroy' in data && typeof data.destroy === 'function') {
    (data as {destroy: () => void}).destroy();
  }
}

function formatConnectError(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as {response?: unknown}).response;
    if (response && typeof response === 'object') {
      const {status, statusText} = response as {status?: unknown; statusText?: unknown};
      if (typeof status === 'number') {
        const reason = typeof statusText === 'string' && statusText ? ` ${statusText}` : '';
        return `HTTP ${status}${reason}`;
      }
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return String(err);
}

/** The length declared by the last `Content-Length` header in `headers`, if any. */
function findContentLength(headers: Buffer): number | undefined {
  const match = [...headers.toString('latin1').matchAll(CONTENT_LENGTH_RE)].at(-1);
  return match ? Number(match[1]) : undefined;
}

/**
 * Whether the delimiter of the next part starts at `pos` of `data`, or `undefined` if `data` ends
 * before that can be told.
 */
function isNextPartAt(data: Buffer, pos: number): boolean | undefined {
  for (const prefix of NEXT_PART_PREFIXES) {
    const head = data.subarray(pos, pos + prefix.length);
    if (head.equals(prefix)) {
      return true;
    }
    if (head.length < prefix.length && head.equals(prefix.subarray(0, head.length))) {
      return undefined;
    }
  }
  return false;
}

function noop(): void {}
