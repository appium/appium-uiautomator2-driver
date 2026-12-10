import type {BidiEventMap} from '@appium/types';
import {AndroidDriver} from 'appium-android-driver';

/** The BiDi events that the driver emits itself, on top of the ones of the Android driver */
export const bidiEventMap: BidiEventMap = {
  ...AndroidDriver.newBidiEvents,
  'appium:uiautomator2': {contextUpdated: {}},
};
