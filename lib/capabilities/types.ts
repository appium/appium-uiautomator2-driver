import type {DriverCaps, DriverOpts, W3CDriverCaps} from '@appium/types';

import type {Uiautomator2Constraints} from './constraints.js';

/** Driver options */
export type Uiautomator2DriverOpts = DriverOpts<Uiautomator2Constraints>;

/** Session capabilities without vendor prefixes */
export type Uiautomator2DriverCaps = DriverCaps<Uiautomator2Constraints>;

/** Capabilities of a W3C session request */
export type W3CUiautomator2DriverCaps = W3CDriverCaps<Uiautomator2Constraints>;
