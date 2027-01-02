import type {StringRecord} from '@appium/types';
import {errors} from 'appium/driver.js';
import {util} from 'appium/support.js';

import type {AndroidUiautomator2Driver} from '../driver.js';
import type {ActionResult} from './types.js';

declare module '../driver.js' {
  interface AndroidUiautomator2Driver {
    mobileGetActionHistory(
      ...args: Parameters<typeof mobileGetActionHistory>
    ): ReturnType<typeof mobileGetActionHistory>;
    mobileScheduleAction(...args: Parameters<typeof mobileScheduleAction>): ReturnType<typeof mobileScheduleAction>;
    mobileUnscheduleAction(
      ...args: Parameters<typeof mobileUnscheduleAction>
    ): ReturnType<typeof mobileUnscheduleAction>;
    releaseActions(...args: Parameters<typeof releaseActions>): ReturnType<typeof releaseActions>;
  }
}

/**
 * Schedules a recurring action to be performed at specified intervals.
 * @param name - Unique name for the scheduled action.
 * @param steps - Array of action steps to be executed.
 * @param maxPass - Maximum number of successful executions before stopping.
 * @param maxFail - Maximum number of failed executions before stopping.
 * @param times - Total number of times to execute the action.
 * @param intervalMs - Interval in milliseconds between action executions.
 * @param maxHistoryItems - Maximum number of history items to keep.
 * @returns The result of scheduling the action.
 */
export async function mobileScheduleAction(
  this: AndroidUiautomator2Driver,
  name: string,
  steps: StringRecord[],
  maxPass?: number,
  maxFail?: number,
  times?: number,
  intervalMs?: number,
  maxHistoryItems?: number,
): Promise<any> {
  return await this.uiautomator2.jwproxy.command('/appium/schedule_action', 'POST', {
    name,
    steps,
    maxFail,
    maxPass,
    times,
    intervalMs,
    maxHistoryItems,
  });
}

/**
 * Gets the execution history for a scheduled action.
 * @param name - Name of the scheduled action.
 * @returns The action execution history containing repeats and step results.
 */
export async function mobileGetActionHistory(this: AndroidUiautomator2Driver, name: string): Promise<ActionResult> {
  return (await this.uiautomator2.jwproxy.command('/appium/action_history', 'POST', {
    name,
  })) as ActionResult;
}

/**
 * Unschedules a previously scheduled action.
 * @param name - Name of the scheduled action to unschedule.
 * @returns The result of unscheduling the action.
 */
export async function mobileUnscheduleAction(this: AndroidUiautomator2Driver, name: string): Promise<any> {
  return await this.uiautomator2.jwproxy.command('/appium/unschedule_action', 'POST', {name});
}

/**
 * Performs a sequence of actions.
 * @param actions - The driver converts all pointer sources to touch unless
 * `useNativePointerTypes` is enabled. An omitted pointer type always defaults to touch.
 * @throws {errors.InvalidArgumentError} If native types are enabled and pointer
 * parameters are malformed or the pointer type is unknown.
 */
export async function performActions(this: AndroidUiautomator2Driver, actions: StringRecord[]): Promise<void> {
  const normalizedActions = actions.map((action) => {
    if (action?.type !== 'pointer') {
      return action;
    }
    // Some clients use mouse for finger gestures. Only opt-in sessions use the supplied type.
    if (!this.opts.useNativePointerTypes) {
      return {...action, parameters: {pointerType: 'touch'}};
    }
    const {parameters = {}} = action;
    if (!util.isPlainObject(parameters)) {
      throw new errors.InvalidArgumentError('Pointer parameters must be an object');
    }
    const {pointerType} = parameters;
    if (pointerType === undefined) {
      return {...action, parameters: {...parameters, pointerType: 'touch'}};
    }
    if (pointerType !== 'touch' && pointerType !== 'mouse' && pointerType !== 'pen') {
      throw new errors.InvalidArgumentError('pointerType must be touch, mouse or pen');
    }
    return action;
  });
  await this.uiautomator2.jwproxy.command('/actions', 'POST', {actions: normalizedActions});
}

/**
 * Release pointers held by earlier W3C actions.
 */
export async function releaseActions(this: AndroidUiautomator2Driver): Promise<void> {
  // Older servers have no DELETE /actions route, including devices with a preinstalled server.
  if (this.uiautomator2.supportsTouchRelease) {
    await this.uiautomator2.jwproxy.command('/actions', 'DELETE');
  }
}
