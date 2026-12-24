const LIMIT = 1024;
const HEADER_LIMIT = LIMIT / 4 - 1;
// AndroidJUnitRunner prints "Error in testName(...):" before the qualified exception.
const EXCEPTION = /(?:^|[\s=:])(?:[\w$]+\.)+[\w$]*(?:Error|Exception|Throwable)(?=[:\s]|$)/;
const CAUSE = /^\s*Caused by:/;

interface Header {
  index: number;
  text: string;
}

/** Keep a bounded tail plus the first exception and the most recent cause. */
export class StartupOutput {
  private readonly lines: string[] = [];
  private length = 0;
  private firstIndex = 0;
  private exception?: Header;
  private cause?: Header;

  /** Ignore blank lines and bound retained text as each instrumentation line arrives. */
  add(line: string): void {
    if (!line.trim()) {
      return;
    }

    const index = this.firstIndex + this.lines.length;
    const isCause = CAUSE.test(line);
    const isException = !this.exception && !isCause && EXCEPTION.test(line);
    if (isCause || isException) {
      const header = {index, text: shorten(line, HEADER_LIMIT)};
      if (isCause) {
        this.cause = header;
      } else {
        this.exception = header;
      }
    }

    if (line.length > LIMIT && this.lines.length && !isCause && !isException) {
      // A separate omission marker must never evict the only useful diagnostic.
      const last = this.lines.length - 1;
      const previous = this.lines[last];
      if (previous.length >= LIMIT - 1) {
        this.lines[last] = shorten(previous + '…', LIMIT);
        this.length += this.lines[last].length - previous.length;
        return;
      }
      line = '…';
    }
    line = shorten(line, LIMIT);
    this.lines.push(line);
    this.length += line.length + 1;
    while (this.length > LIMIT + 1) {
      this.length -= this.lines[0].length + 1;
      this.lines.shift();
      this.firstIndex++;
    }
  }

  /** Keep headers in place unless they have fallen outside the final 1024-character excerpt. */
  toString(): string {
    if (!this.firstIndex) {
      return this.lines.join('\n');
    }

    const headers = [this.exception, this.cause].filter((h): h is Header => !!h).sort((a, b) => a.index - b.index);
    let remaining = this.length;
    for (let i = 0; i < this.lines.length; i++) {
      const prefix = [...headers.filter((h) => h.index < this.firstIndex + i).map((h) => h.text), '…'].join('\n');
      if (prefix.length + remaining <= LIMIT) {
        return [prefix, ...this.lines.slice(i)].join('\n');
      }
      if (i === this.lines.length - 1) {
        return prefix + '\n' + shorten(this.lines[i], LIMIT - prefix.length - 1);
      }
      remaining -= this.lines[i].length + 1;
    }
    return '';
  }
}

function shorten(line: string, limit: number): string {
  return line.length <= limit ? line : line.slice(0, limit - 1).replace(/[\uD800-\uDBFF]$/u, '') + '…';
}
