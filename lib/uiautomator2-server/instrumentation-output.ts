const ELLIPSIS = '…';
const LIMIT = 1024;
// Reserve at most half the output for the two headers and their newlines.
const HEADER_LIMIT = LIMIT / 4 - 1;
// Skip the AndroidJUnitRunner "Error in testName(...):" banner but allow names without a package.
const EXCEPTION = /(?:^|[\s=:])(?!Error in )(?:[\w$]+\.)*[\w$]*(?:Error|Exception|Throwable)(?=[:\s]|$)/;
const CAUSE = /^\s*Caused by:/;

interface Header {
  index: number;
  text: string;
}

/** Keep a bounded tail plus the first exception and the most recent cause. */
export class StartupOutput {
  private readonly lines: string[] = [];
  // Count a newline for every line, including the last one, to simplify eviction.
  private bufferedLength = 0;
  private firstIndex = 0;
  private exception?: Header;
  private cause?: Header;

  /** Ignore blank lines and bound retained text as each instrumentation line arrives. */
  add(line: string): void {
    if (!line.trim()) {
      return;
    }

    const isHeader = this.recordHeader(line);
    if (!isHeader && line.length > LIMIT && this.lines.length) {
      // A separate omission marker must never evict the only useful diagnostic.
      const last = this.lines.length - 1;
      const previous = this.lines[last];
      if (previous.length + 1 + ELLIPSIS.length > LIMIT) {
        this.lines[last] = shorten(previous + ELLIPSIS, LIMIT);
        this.bufferedLength += this.lines[last].length - previous.length;
        return;
      }
      line = ELLIPSIS;
    }
    // Leave room for preceding diagnostics when a header cannot fit even on its own.
    const oversizedHeader = isHeader && line.length > LIMIT && this.lines.length > 0;
    line = shorten(line, oversizedHeader ? HEADER_LIMIT : LIMIT);
    this.lines.push(line);
    this.bufferedLength += line.length + 1;
    while (this.bufferedLength > LIMIT + 1) {
      this.bufferedLength -= this.lines[0].length + 1;
      this.lines.shift();
      this.firstIndex++;
    }
  }

  /** Keep headers in place unless they have fallen outside the final 1024-character excerpt. */
  toString(): string {
    if (!this.firstIndex) {
      return this.lines.join('\n');
    }

    const headers = [this.exception, this.cause].filter((h) => h !== undefined).sort((a, b) => a.index - b.index);
    // JUnit may repeat the failure. Keep its original ordering if both copies fall out.
    const lastException = this.exception ? this.lines.lastIndexOf(this.exception.text) : -1;
    let remaining = this.bufferedLength;
    for (let i = 0; i < this.lines.length; i++) {
      let prefix = '';
      for (const header of headers) {
        if (header.index < this.firstIndex + i && (header !== this.exception || lastException < i)) {
          prefix += shorten(header.text, HEADER_LIMIT) + '\n';
        }
      }
      const available = LIMIT - prefix.length - ELLIPSIS.length;
      if (remaining <= available || i === this.lines.length - 1) {
        const tail = this.lines.slice(i).join('\n');
        return prefix + ELLIPSIS + '\n' + shorten(tail, available - 1);
      }
      remaining -= this.lines[i].length + 1;
    }
    return '';
  }

  /** Remember the first exception and the latest cause, preserving their original positions. */
  private recordHeader(line: string): boolean {
    const index = this.firstIndex + this.lines.length;
    if (CAUSE.test(line)) {
      this.cause = {index, text: shorten(line, HEADER_LIMIT)};
    } else if (!this.exception && EXCEPTION.test(line)) {
      // Compare the full buffered line, not just its 255-character excerpt.
      this.exception = {index, text: shorten(line, LIMIT)};
    } else {
      return false;
    }
    return true;
  }
}

function shorten(line: string, limit: number): string {
  return line.length <= limit
    ? line
    : line.slice(0, limit - ELLIPSIS.length).replace(/[\uD800-\uDBFF]$/u, '') + ELLIPSIS;
}
