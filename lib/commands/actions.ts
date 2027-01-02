import type {StringRecord} from '@appium/types';
import {errors} from 'appium/driver.js';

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
 * @param actions - Array of action objects to perform. Pointer actions are automatically converted to touch type.
 */
export async function performActions(this: AndroidUiautomator2Driver, actions: StringRecord[]): Promise<void> {
  if (!Array.isArray(actions)) {
    throw new errors.InvalidArgumentError('actions must be an array');
  }
  // Selenium defaults to mouse. Keep the source ID so a later request can continue the touch.
  const normalizedActions = actions.map((action, index) => {
    if (!action || typeof action !== 'object' || Array.isArray(action)) {
      throw new errors.InvalidArgumentError(`actions[${index}] must be an object`);
    }
    if (action.type !== 'pointer') {
      return action;
    }
    // Validate before the native touch conversion replaces the caller's parameters.
    const {parameters = {}} = action;
    if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters)) {
      throw new errors.InvalidArgumentError(`actions[${index}].parameters must be an object`);
    }
    if (Object.hasOwn(parameters, 'pointerType') && !['mouse', 'pen', 'touch'].includes(parameters.pointerType)) {
      throw new errors.InvalidArgumentError(`actions[${index}].parameters.pointerType must be mouse, pen or touch`);
    }
    return {...action, parameters: {pointerType: 'touch'}};
  });
  this.log.debug(`Preprocessed actions: ${JSON.stringify(normalizedActions, null, '  ')}`);
  await this.uiautomator2.jwproxy.command('/actions', 'POST', {actions: normalizedActions});
}

/**
 * Lift any fingers left down by earlier W3C actions.
 */
export async function releaseActions(this: AndroidUiautomator2Driver): Promise<void> {
  // Older servers have no DELETE /actions route, including devices with a preinstalled server.
  if (this.uiautomator2.supportsTouchRelease) {
    await this.uiautomator2.jwproxy.command('/actions', 'DELETE');
  }
}
