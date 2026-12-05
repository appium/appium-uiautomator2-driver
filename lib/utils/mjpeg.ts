import {Transform, Writable, type Readable, type TransformCallback, type WritableOptions} from 'node:stream';

import {logger} from 'appium/support.js';
import axios from 'axios';

import {requireSharp} from './image.js';

const log = logger.getLogger('MJPEG');

const DEFAULT_SERVER_TIMEOUT_MS = 10000;
const JPEG_SOI = Buffer.from([0xff, 0xd8]);
const JPEG_EOI = Buffer.from([0xff, 0xd9]);
const CONTENT_LENGTH_RE = /Content-Length:\s*(\d+)/i;

/**
 * Extracts individual JPEG frames out of a multipart MJPEG-over-HTTP byte stream by
 * scanning for JPEG start/end-of-image markers and the multipart `Content-Length` header.
 */
export class MjpegFrameParser extends Transform {
  private buffer: Buffer | null = null;
  private expectedLength = 0;
  private bytesWritten = 0;
  private isReading = false;

  /* eslint-disable promise/prefer-await-to-callbacks -- Transform._transform is callback-based */
  override _transform(chunk: Buffer, _encoding: BufferEncoding, callback: TransformCallback): void {
    let pos = 0;
    while (pos < chunk.length) {
      if (!this.buffer) {
        const lengthMatch = CONTENT_LENGTH_RE.exec(chunk.subarray(pos).toString('latin1'));
        if (!lengthMatch) {
          break;
        }
        pos += lengthMatch.index + lengthMatch[0].length;
        const length = Number(lengthMatch[1]);
        if (length > 0) {
          this.expectedLength = length;
          this.buffer = Buffer.alloc(length);
          this.bytesWritten = 0;
          this.isReading = false;
        }
        continue;
      }

      if (!this.isReading) {
        const startIdx = chunk.indexOf(JPEG_SOI, pos);
        if (startIdx === -1) {
          // If a new Content-Length header arrives before the previous frame's SOI ever
          // appeared, abandon the incomplete header instead of stalling forever.
          const nextHeader = CONTENT_LENGTH_RE.exec(chunk.subarray(pos).toString('latin1'));
          if (nextHeader) {
            this.resetFrame();
            continue;
          }
          break;
        }
        pos = startIdx;
        this.isReading = true;
      }

      const remaining = this.expectedLength - this.bytesWritten;
      const frameEndLimit = Math.min(chunk.length, pos + remaining);
      const rawEndIdx = chunk.indexOf(JPEG_EOI, pos);
      // Only treat an EOI as belonging to the current frame if it ends within the
      // remaining declared byte budget; otherwise it belongs to a coalesced later frame.
      const endIdx = rawEndIdx > -1 && rawEndIdx + JPEG_EOI.length <= frameEndLimit ? rawEndIdx : -1;
      const copyEnd = endIdx > -1 ? endIdx + JPEG_EOI.length : frameEndLimit;
      const copied = chunk.copy(this.buffer, this.bytesWritten, pos, copyEnd);
      this.bytesWritten += copied;
      pos += copied;

      if (endIdx > -1 || this.bytesWritten >= this.expectedLength) {
        this.emitFrame();
      } else {
        break;
      }
    }
    callback();
  }
  /* eslint-enable promise/prefer-await-to-callbacks */

  private emitFrame(): void {
    if (this.buffer) {
      // Only push what was actually copied: the buffer is allocated to `expectedLength`
      // up front, so pushing it as-is would leak trailing zero bytes whenever fewer
      // bytes were actually written (e.g. a mismatched/truncated Content-Length).
      this.push(this.buffer.subarray(0, this.bytesWritten));
    }
    // Clear the frame state so an unrelated later chunk (e.g. one with a JPEG SOI
    // marker but no Content-Length header) cannot be appended onto a buffer that
    // has already been pushed downstream.
    this.resetFrame();
  }

  private resetFrame(): void {
    this.isReading = false;
    this.buffer = null;
    this.expectedLength = 0;
    this.bytesWritten = 0;
  }
}

const noop = () => {};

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
  private responseStream: Readable | null = null;
  private consumer: MjpegFrameParser | null = null;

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
    this.responseStream = null;
    this.consumer = null;
    this.lastChunk = null;
    this.updateCount = 0;
  }

  async start(serverTimeout = DEFAULT_SERVER_TIMEOUT_MS): Promise<void> {
    this.stop();

    this.consumer = new MjpegFrameParser();
    const url = this.url;
    // Bound only the connect phase with an abort signal; axios's own `timeout` option would
    // otherwise keep ticking for the whole request lifetime and race with the "first frame"
    // watchdog below, since both would share the same deadline.
    const connectController = new AbortController();
    const connectTimeoutId = setTimeout(() => connectController.abort(), serverTimeout);
    try {
      try {
        this.responseStream = (
          await axios({
            url,
            responseType: 'stream',
            signal: connectController.signal,
          })
        ).data as Readable;
      } catch (e) {
        let message: string;
        const resp =
          e && typeof e === 'object' && 'response' in e
            ? (e as {response?: {status?: number; statusText?: string}}).response
            : undefined;
        if (resp?.status) {
          message = `HTTP ${resp.status}${resp.statusText ? ` ${resp.statusText}` : ''}`;
        } else if (e instanceof Error) {
          message = e.message;
        } else {
          message = String(e);
        }
        throw new Error(`Cannot connect to the MJPEG stream at ${url}. Original error: ${message}`, {
          cause: e,
        });
      }
    } finally {
      clearTimeout(connectTimeoutId);
    }

    const onErr = (err: Error) => {
      this.lastChunk = null;
      log.error(`Error getting MJPEG screenshot chunk: ${err.message}`);
      this.errorHandler(err);
      this.registerStartFailure?.(err);
    };
    const onClose = () => {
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

    (this.responseStream as Readable & {pipe<T extends Writable>(dest: T): T})
      .once('close', onClose)
      .on('error', onErr)
      .pipe(this.consumer)
      .pipe(this);

    try {
      await startPromise;
    } catch (err) {
      // Do not leak the underlying HTTP connection/pipes if we never reached a usable state.
      this.stop();
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  stop(): void {
    if (this.consumer) {
      this.consumer.unpipe(this);
    }
    if (this.responseStream) {
      if (this.consumer) {
        this.responseStream.unpipe(this.consumer);
      }
      this.responseStream.destroy();
    }
    this.clear();
  }

  /* eslint-disable promise/prefer-await-to-callbacks -- Writable._write is callback-based */
  override _write(chunk: Buffer | string, _encoding: BufferEncoding, callback: (error?: Error | null) => void): void {
    this.lastChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.updateCount++;
    if (this.registerStartSuccess) {
      this.registerStartSuccess();
      this.registerStartSuccess = null;
    }
    callback();
  }
  /* eslint-enable promise/prefer-await-to-callbacks */
}
