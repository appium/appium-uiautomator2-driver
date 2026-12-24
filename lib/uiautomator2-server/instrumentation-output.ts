const LIMIT = 1024;
const EXCEPTION = /(?:^|[\s=:])(?:[\w$]+\.)*[\w$]*(?:Error|Exception|Throwable)(?=[:\s]|$)/;
const CAUSE = /^\s*Caused by:/;

/** Keep the first exception and distinct causes even when a repeated JUnit trace displaces them. */
export class StartupOutput {
  private readonly headers = new Set<string>();
  private readonly lines: string[] = [];
  private length = 0;
  private omitted = false;
  private foundException = false;

  add(line: string): void {
    if (!line.trim()) {
      return;
    }
    const cause = CAUSE.test(line);
    const isHeader = cause || (!this.foundException && EXCEPTION.test(line));
    if (isHeader) {
      this.foundException ||= !cause;
      // Reserve at least half of the excerpt for the final lines.
      const header = shorten(line, LIMIT / 4 - 1);
      if ([...this.headers, header].join('\n').length <= LIMIT / 2) {
        this.headers.add(header);
      }
    }

    if (line.length > LIMIT && this.lines.length) {
      line = isHeader ? shorten(line, LIMIT / 4 - 1) : '…';
    }
    line = shorten(line, LIMIT);
    this.lines.push(line);
    this.length += line.length + 1;
    while (this.length > LIMIT + 1) {
      this.length -= this.lines[0].length + 1;
      this.lines.shift();
      this.omitted = true;
    }
  }

  /** Return at most 1024 characters, marking gaps between the exception chain and the tail. */
  toString(): string {
    if (!this.omitted) {
      return this.lines.join('\n');
    }
    const prefix = [...this.headers, '…'].join('\n');
    let tail = '';
    for (let i = this.lines.length - 1; i >= 0; i--) {
      const line = this.lines[i];
      if (this.headers.has(line)) {
        continue;
      }
      const available = LIMIT - prefix.length - tail.length - 1;
      if (line.length > available && tail) {
        break;
      }
      tail = '\n' + shorten(line, available) + tail;
    }
    return prefix + tail;
  }
}

function shorten(line: string, limit: number): string {
  return line.length <= limit ? line : line.slice(0, limit - 1).replace(/[\uD800-\uDBFF]$/u, '') + '…';
}
