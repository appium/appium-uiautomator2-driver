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
