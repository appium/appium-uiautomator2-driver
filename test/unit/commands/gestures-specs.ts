import assert from 'node:assert/strict';
import {describe, it, beforeEach, afterEach} from 'node:test';

import {util} from 'appium/support.js';
import sinon from 'sinon';

import {AndroidUiautomator2Driver} from '../../../lib/driver.js';

describe('Gestures', function () {
  let driver: AndroidUiautomator2Driver;
  let commandStub: sinon.SinonStub;
  let warnStub: sinon.SinonStub;

  beforeEach(function () {
    driver = new AndroidUiautomator2Driver();
    commandStub = sinon.stub().resolves(true);
    driver.uiautomator2 = {jwproxy: {command: commandStub}} as any;
    warnStub = sinon.stub(driver.log, 'warn');
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('mobile: clickGesture', function () {
    it('should pass the element and the offset', async function () {
      await driver.execute('mobile: clickGesture', {elementId: 'el1', x: 10, y: 20});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/click');
      assert.equal(method, 'POST');
      assert.deepEqual(payload, {origin: util.wrapElement('el1'), offset: {x: 10, y: 20}});
    });

    it('should pass zero coordinates without an element', async function () {
      await driver.execute('mobile: clickGesture', {x: 0, y: 0});
      const payload = commandStub.firstCall.args[2];
      assert.equal(payload.origin, undefined);
      assert.deepEqual(payload.offset, {x: 0, y: 0});
    });

    it('should drop an incomplete offset', async function () {
      await driver.execute('mobile: clickGesture', {elementId: 'el1', x: 10});
      assert.equal(commandStub.firstCall.args[2].offset, undefined);
    });
  });

  describe('mobile: longClickGesture', function () {
    it('should pass the element, the offset and the duration', async function () {
      await driver.execute('mobile: longClickGesture', {elementId: 'el1', x: 10, y: 20, duration: 1500});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/long_click');
      assert.equal(method, 'POST');
      assert.deepEqual(payload, {origin: util.wrapElement('el1'), offset: {x: 10, y: 20}, duration: 1500});
    });
  });

  describe('mobile: doubleClickGesture', function () {
    it('should pass the element and the offset', async function () {
      await driver.execute('mobile: doubleClickGesture', {elementId: 'el1', x: 10, y: 20});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/double_click');
      assert.equal(method, 'POST');
      assert.deepEqual(payload, {origin: util.wrapElement('el1'), offset: {x: 10, y: 20}});
    });
  });

  describe('mobile: dragGesture', function () {
    it('should pass the start and end points and the speed', async function () {
      await driver.execute('mobile: dragGesture', {startX: 1, startY: 2, endX: 3, endY: 4, speed: 500});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/drag');
      assert.equal(method, 'POST');
      assert.deepEqual(payload, {origin: undefined, start: {x: 1, y: 2}, end: {x: 3, y: 4}, speed: 500});
    });

    it('should drag an element without a start point', async function () {
      await driver.execute('mobile: dragGesture', {elementId: 'el1', endX: 3, endY: 4});
      const payload = commandStub.firstCall.args[2];
      assert.deepEqual(payload.origin, util.wrapElement('el1'));
      assert.equal(payload.start, undefined);
      assert.deepEqual(payload.end, {x: 3, y: 4});
    });
  });

  describe('mobile: flingGesture', function () {
    it('should pass the element, the direction and the speed', async function () {
      await driver.execute('mobile: flingGesture', {elementId: 'el1', direction: 'down', speed: 500});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/fling');
      assert.equal(method, 'POST');
      assert.deepEqual(payload, {origin: util.wrapElement('el1'), area: undefined, direction: 'down', speed: 500});
    });

    it('should pass the area', async function () {
      await driver.execute('mobile: flingGesture', {direction: 'up', left: 1, top: 2, width: 3, height: 4});
      assert.deepEqual(commandStub.firstCall.args[2], {
        origin: undefined,
        area: {left: 1, top: 2, width: 3, height: 4},
        direction: 'up',
        speed: undefined,
      });
    });

    it('should return whether further scrolling is possible', async function () {
      commandStub.resolves(false);
      assert.equal(await driver.execute('mobile: flingGesture', {elementId: 'el1', direction: 'down'}), false);
    });
  });

  describe('mobile: pinchCloseGesture', function () {
    it('should pass the element, the percent and the speed', async function () {
      await driver.execute('mobile: pinchCloseGesture', {elementId: 'el1', percent: 0.5, speed: 500});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/pinch_close');
      assert.equal(method, 'POST');
      assert.deepEqual(payload, {origin: util.wrapElement('el1'), area: undefined, percent: 0.5, speed: 500});
    });

    it('should pass the area', async function () {
      await driver.execute('mobile: pinchCloseGesture', {percent: 0.5, left: 1, top: 2, width: 3, height: 4});
      assert.deepEqual(commandStub.firstCall.args[2], {
        origin: undefined,
        area: {left: 1, top: 2, width: 3, height: 4},
        percent: 0.5,
        speed: undefined,
      });
    });
  });

  describe('mobile: pinchOpenGesture', function () {
    it('should pass the element, the percent and the speed', async function () {
      await driver.execute('mobile: pinchOpenGesture', {elementId: 'el1', percent: 0.5, speed: 500});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/pinch_open');
      assert.equal(method, 'POST');
      assert.deepEqual(payload, {origin: util.wrapElement('el1'), area: undefined, percent: 0.5, speed: 500});
    });

    it('should pass the area', async function () {
      await driver.execute('mobile: pinchOpenGesture', {percent: 0.5, left: 1, top: 2, width: 3, height: 4});
      assert.deepEqual(commandStub.firstCall.args[2], {
        origin: undefined,
        area: {left: 1, top: 2, width: 3, height: 4},
        percent: 0.5,
        speed: undefined,
      });
    });
  });

  describe('mobile: swipeGesture', function () {
    it('should pass the element, the direction, the percent and the speed', async function () {
      await driver.execute('mobile: swipeGesture', {elementId: 'el1', direction: 'left', percent: 0.5, speed: 500});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/swipe');
      assert.equal(method, 'POST');
      assert.deepEqual(payload, {
        origin: util.wrapElement('el1'),
        area: undefined,
        direction: 'left',
        percent: 0.5,
        speed: 500,
      });
    });

    it('should pass the area', async function () {
      await driver.execute('mobile: swipeGesture', {
        direction: 'right',
        percent: 0.5,
        left: 1,
        top: 2,
        width: 3,
        height: 4,
      });
      assert.deepEqual(commandStub.firstCall.args[2], {
        origin: undefined,
        area: {left: 1, top: 2, width: 3, height: 4},
        direction: 'right',
        percent: 0.5,
        speed: undefined,
      });
    });
  });

  describe('fling, pinch and swipe with a partial area', function () {
    const gestures = [
      ['mobile: flingGesture', {direction: 'up'}],
      ['mobile: pinchCloseGesture', {percent: 0.5}],
      ['mobile: pinchOpenGesture', {percent: 0.5}],
      ['mobile: swipeGesture', {direction: 'right', percent: 0.5}],
    ] as const;

    for (const [script, args] of gestures) {
      it(`${script} should reject a partial area`, async function () {
        await assert.rejects(driver.execute(script, {...args, left: 1, top: 2}), /must be provided together/);
        assert.equal(commandStub.callCount, 0);
      });

      it(`${script} should ignore a partial area if an element is given`, async function () {
        await driver.execute(script, {...args, elementId: 'el1', left: 1, top: 2});
        assert.equal(commandStub.callCount, 1);
        assert.deepEqual(commandStub.firstCall.args[2].origin, util.wrapElement('el1'));
        assert.equal(commandStub.firstCall.args[2].area, undefined);
      });
    }
  });

  describe('mobile: scrollGesture', function () {
    it('should accept neither an element nor an area', async function () {
      await driver.execute('mobile: scrollGesture', {direction: 'down', percent: 1});
      const [endpoint, method, payload] = commandStub.firstCall.args;
      assert.equal(endpoint, '/appium/gestures/scroll');
      assert.equal(method, 'POST');
      assert.equal(payload.origin, undefined);
      assert.equal(payload.area, undefined);
    });

    it('should pass the complete area', async function () {
      await driver.execute('mobile: scrollGesture', {
        direction: 'down',
        percent: 1,
        left: 1,
        top: 2,
        width: 3,
        height: 4,
      });
      assert.deepEqual(commandStub.firstCall.args[2].area, {left: 1, top: 2, width: 3, height: 4});
    });

    it('should reject a partial area', async function () {
      await assert.rejects(
        driver.execute('mobile: scrollGesture', {direction: 'down', percent: 1, left: 1, top: 2}),
        /must be provided together/,
      );
      assert.equal(commandStub.callCount, 0);
    });

    it('should ignore a partial area if an element is given', async function () {
      await driver.execute('mobile: scrollGesture', {elementId: 'el1', direction: 'down', percent: 1, left: 1, top: 2});
      assert.equal(commandStub.callCount, 1);
      assert.equal(commandStub.firstCall.args[2].area, undefined);
    });
  });

  describe('mobile: scrollBackTo', function () {
    it('should put both elements in the endpoint', async function () {
      await driver.execute('mobile: scrollBackTo', {elementId: 'el1', elementToId: 'el2'});
      assert.deepEqual(commandStub.firstCall.args, ['/appium/element/el1/scroll_to/el2', 'POST', {}]);
    });

    it('should accept a W3C element object as the target', async function () {
      await driver.execute('mobile: scrollBackTo', {
        elementId: 'el1',
        elementToId: {[util.W3C_WEB_ELEMENT_IDENTIFIER]: 'el2'},
      });
      assert.equal(commandStub.firstCall.args[0], '/appium/element/el1/scroll_to/el2');
    });

    it('should reject an empty element id', async function () {
      await assert.rejects(
        driver.execute('mobile: scrollBackTo', {elementId: '', elementToId: 'el2'}),
        /Both elementId and elementToId/,
      );
      assert.equal(commandStub.callCount, 0);
    });

    it('should reject an empty target element id', async function () {
      await assert.rejects(
        driver.execute('mobile: scrollBackTo', {elementId: 'el1', elementToId: ''}),
        /Both elementId and elementToId/,
      );
      assert.equal(commandStub.callCount, 0);
    });
  });

  describe('mobile: scroll', function () {
    it('should warn once per session about the UiAutomator strategy', async function () {
      const args = {strategy: '-android uiautomator', selector: 'new UiSelector().text("a")'};
      await driver.execute('mobile: scroll', args);
      await driver.execute('mobile: scroll', args);
      assert.equal(warnStub.callCount, 1);
      assert.match(warnStub.firstCall.args[0], /UiScrollable/);
    });

    it('should not warn about other strategies', async function () {
      await driver.execute('mobile: scroll', {strategy: 'accessibility id', selector: 'a'});
      assert.equal(warnStub.callCount, 0);
    });
  });
});
