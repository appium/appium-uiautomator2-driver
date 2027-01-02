import type {Element as AppiumElement, StringRecord} from '@appium/types';
import type {FindElementOpts} from 'appium-android-driver';

import {cssToNativeLocator} from '../css/index.js';
import type {AndroidUiautomator2Driver} from '../driver.js';
import {warnIfUiScrollableLocator} from '../utils/deprecation.js';

// we override the xpath search for this first-visible-child selector, which
// looks like /*[@firstVisible="true"], //*[@firstVisible="true"],
// ./*[@firstVisible="true"], or .//*[@firstVisible="true"]. Only the whole
// selector matches, and only with a context element, since the server route
// requires :id.
const MAGIC_FIRST_VIS_CHILD_SEL = /^\.?\/{1,2}\*\[@firstVisible ?= ?('|")true\1\]$/;

// Only the whole selector is replaced: in a longer expression, such as
// (//*[@scrollable="true"])[2] or //*[@scrollable="true"]//*[@text="A"],
// it would select the scrollable views instead of what the expression selects
const MAGIC_SCROLLABLE_SEL = /^\/\/\*\[@scrollable ?= ?('|")true\1\]$/;
const MAGIC_SCROLLABLE_BY = 'scrollable == true';

/**
 * Overrides helpers.doFindElementOrEls functionality of appium-android-driver.
 * Handles special xpath selectors and CSS selector conversion.
 * @param params - Element finding options including strategy, selector, context, and multiple flag.
 * @returns A single element if `params.multiple` is false, or an array of elements if true.
 */
export async function doFindElementOrEls(
  this: AndroidUiautomator2Driver,
  params: FindElementOpts & {multiple: true},
): Promise<AppiumElement[]>;
export async function doFindElementOrEls(
  this: AndroidUiautomator2Driver,
  params: FindElementOpts & {multiple: false},
): Promise<AppiumElement>;
export async function doFindElementOrEls(
  this: AndroidUiautomator2Driver,
  params: FindElementOpts,
): Promise<AppiumElement | AppiumElement[]> {
  const uiautomator2 = this.uiautomator2;
  if (params.strategy === 'xpath' && params.context && MAGIC_FIRST_VIS_CHILD_SEL.test(params.selector)) {
    const elementId = params.context;
    const element = (await uiautomator2.jwproxy.command(
      `/appium/element/${elementId}/first_visible`,
      'GET',
      {},
    )) as AppiumElement;
    // A container has at most one first visible child, but find elements must still return a list
    return params.multiple ? [element] : element;
  }
  if (params.strategy === 'xpath' && MAGIC_SCROLLABLE_SEL.test(params.selector)) {
    params.strategy = '-android predicate string';
    params.selector = MAGIC_SCROLLABLE_BY;
  }
  if (params.strategy === 'css selector') {
    // The server applies this setting only to the 'id' strategy
    const {disableIdLocatorAutocompletion} = this.settings.getSettings() as StringRecord;
    ({strategy: params.strategy, selector: params.selector} = await cssToNativeLocator(
      params.selector,
      this.opts.appPackage,
      disableIdLocatorAutocompletion === true,
    ));
  }
  warnIfUiScrollableLocator(this, params.strategy, params.selector);
  return (await uiautomator2.jwproxy.command(`/element${params.multiple ? 's' : ''}`, 'POST', params)) as
    | AppiumElement
    | AppiumElement[];
}
