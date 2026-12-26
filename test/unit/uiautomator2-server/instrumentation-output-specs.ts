import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {StartupOutput} from '../../../lib/uiautomator2-server/instrumentation-output.js';

function render(...lines: string[]): string {
  const output = new StartupOutput();
  for (const line of lines) {
    output.add(line);
  }
  const text = output.toString();
  assert.ok(text.length <= 1024);
  return text;
}

describe('StartupOutput', () => {
  const frames = Array(30).fill('    at org.example.Test.invoke(Test.java:33)');

  for (const header of [
    'java.lang.NoSuchMethodError: missing method',
    'IllegalStateException: boom',
    'Exception in thread "main" RuntimeException: boom',
  ]) {
    it(`ignores the AndroidJUnitRunner banner and keeps ${header}`, () => {
      const text = render('Error in startServer(io.appium.test.Server):', header, ...frames, 'FAILURES!!!');
      assert.ok(text.startsWith(header + '\n'));
      assert.ok(text.endsWith('FAILURES!!!'));
    });
  }

  it('preserves the deepest cause when earlier messages exhaust the header budget', () => {
    const root = 'Caused by: java.io.IOException: ROOT';
    const text = render(
      'java.lang.RuntimeException: ' + 'x'.repeat(500),
      'Caused by: java.lang.ClassNotFoundException: ' + 'y'.repeat(500),
      root,
      ...frames,
    );
    assert.ok(text.startsWith('java.lang.RuntimeException:'));
    assert.ok(text.includes(root));
  });

  it('does not duplicate or move a long header that still fits in the tail', () => {
    const header = 'java.lang.Error: ' + 'x'.repeat(300);
    assert.equal(render('z'.repeat(800), 'noise', header, 'at a.A'), ['…', 'noise', header, 'at a.A'].join('\n'));
  });

  it('keeps a short header next to its frames after earlier lines are evicted', () => {
    assert.equal(
      render('z'.repeat(1000), 'noise', 'java.lang.Error: boom', 'at a.A'),
      '…\nnoise\njava.lang.Error: boom\nat a.A',
    );
  });

  it('keeps the crash diagnostic before an oversized exception', () => {
    const crash = 'INSTRUMENTATION_RESULT: shortMsg=Process crashed.';
    const exception = 'INSTRUMENTATION_RESULT: longMsg=java.lang.RuntimeException: ';
    const text = render(crash, exception + 'x'.repeat(1100), 'INSTRUMENTATION_CODE: 0');
    assert.ok(text.startsWith(crash + '\n' + exception));
    assert.ok(text.endsWith('…\nINSTRUMENTATION_CODE: 0'));
  });

  it('keeps earlier frames before an oversized cause', () => {
    const cause = 'Caused by: java.io.IOException: ';
    const text = render('java.lang.Error: x', ...frames, cause + 'x'.repeat(3000), 'at a.A', '... 3 more');
    assert.ok(text.includes(frames[0] + '\n' + cause));
    assert.ok(text.endsWith('…\nat a.A\n... 3 more'));
  });

  it('does not restore an exception repeated in the tail', () => {
    const header = 'java.lang.Error: boom';
    const text = render(header, ...frames, header, 'at a.A');
    assert.ok(text.endsWith(header + '\nat a.A'));
    assert.equal(text.indexOf(header), text.lastIndexOf(header));
  });

  it('recognizes a repeated exception longer than the restored header', () => {
    const header = 'java.lang.Error: ' + 'x'.repeat(300);
    const text = render(header, ...frames, header, 'at a.A');
    assert.ok(text.startsWith('…\n'));
    assert.ok(text.endsWith(header + '\nat a.A'));
  });

  it('distinguishes exceptions that share a long prefix', () => {
    const common = 'java.lang.Error: ' + 'x'.repeat(300);
    const text = render(common + ' first', ...frames, common + ' second');
    assert.ok(text.startsWith(common.slice(0, 254) + '…\n'));
    assert.ok(text.endsWith(common + ' second'));
  });

  it('restores the original exception before its cause once both copies are evicted', () => {
    const header = 'java.lang.Error: boom';
    const cause = 'Caused by: java.io.IOException: ROOT';
    const text = render(header, cause, ...frames, header, ...frames);
    assert.ok(text.startsWith([header, cause, '…'].join('\n')));
  });

  it('keeps a near-limit diagnostic when an oversized dump follows', () => {
    const diagnostic = 'x'.repeat(1023);
    assert.ok(render(diagnostic, 'y'.repeat(5000)).startsWith(diagnostic));
  });

  it('preserves short traces in order and ignores blank lines', () => {
    assert.equal(
      render('java.lang.Error: boom', ' ', 'at a.A', 'Caused by: java.io.IOException: ROOT'),
      'java.lang.Error: boom\nat a.A\nCaused by: java.io.IOException: ROOT',
    );
  });
});
