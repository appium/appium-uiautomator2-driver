## [10.14.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.13.5...v10.14.0) (2027-01-02)

### Features

* opt into native mouse and pen input with useNativePointerTypes ([#1158](https://github.com/appium/appium-uiautomator2-driver/issues/1158)) ([236e63c](https://github.com/appium/appium-uiautomator2-driver/commit/236e63c04810e615890dda05b5306412107f0416))

## [10.13.5](https://github.com/appium/appium-uiautomator2-driver/compare/v10.13.4...v10.13.5) (2027-01-01)

### Bug Fixes

* do not pull a running recording from the device when the session ends ([#1157](https://github.com/appium/appium-uiautomator2-driver/issues/1157)) ([c68c965](https://github.com/appium/appium-uiautomator2-driver/commit/c68c965288c84b3240e13ae38d3d93b729c03a98))

### Code Refactoring

* gather the capability checks in lib/capabilities ([#1164](https://github.com/appium/appium-uiautomator2-driver/issues/1164)) ([c656c32](https://github.com/appium/appium-uiautomator2-driver/commit/c656c328eaae138714224e87f679c60cdd02a9aa))

## [10.13.4](https://github.com/appium/appium-uiautomator2-driver/compare/v10.13.3...v10.13.4) (2026-12-30)

### Bug Fixes

* respect disableIdLocatorAutocompletion in CSS selectors ([#1159](https://github.com/appium/appium-uiautomator2-driver/issues/1159)) ([0b23867](https://github.com/appium/appium-uiautomator2-driver/commit/0b23867a17aed2e563b15c0366848b3fde43d43f))

## [10.13.3](https://github.com/appium/appium-uiautomator2-driver/compare/v10.13.2...v10.13.3) (2026-12-29)

### Bug Fixes

* clip viewportElementRect to each enclosing frame ([#1146](https://github.com/appium/appium-uiautomator2-driver/issues/1146)) ([d6dd125](https://github.com/appium/appium-uiautomator2-driver/commit/d6dd12571c68aba14032a191129ba7a9ebe5123b))

## [10.13.2](https://github.com/appium/appium-uiautomator2-driver/compare/v10.13.1...v10.13.2) (2026-12-29)

### Bug Fixes

* wait for a replaced session to finish startup and cleanup ([#1156](https://github.com/appium/appium-uiautomator2-driver/issues/1156)) ([eee1d07](https://github.com/appium/appium-uiautomator2-driver/commit/eee1d078922ce8e47fc37adf08487cf7ccfa4e1e))

## [10.13.1](https://github.com/appium/appium-uiautomator2-driver/compare/v10.13.0...v10.13.1) (2026-12-29)

### Bug Fixes

* release W3C touches when supported by the device server ([#1148](https://github.com/appium/appium-uiautomator2-driver/issues/1148)) ([3cc6d63](https://github.com/appium/appium-uiautomator2-driver/commit/3cc6d633dfaa82e8abf8b20e6e7774dc3b3f976f))

## [10.13.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.12.6...v10.13.0) (2026-12-28)

### Features

* add the webScreenshotMode setting with a full-page value ([#1147](https://github.com/appium/appium-uiautomator2-driver/issues/1147)) ([abd2682](https://github.com/appium/appium-uiautomator2-driver/commit/abd2682ae88c0d990104fe12a7df4c6c5d446f7d))

## [10.12.6](https://github.com/appium/appium-uiautomator2-driver/compare/v10.12.5...v10.12.6) (2026-12-28)

### Bug Fixes

* handle network connection commands in a web context ([#1151](https://github.com/appium/appium-uiautomator2-driver/issues/1151)) ([ae5c999](https://github.com/appium/appium-uiautomator2-driver/commit/ae5c9997c06a9b2bf85a842ac4d1b33fbadcc015))

## [10.12.5](https://github.com/appium/appium-uiautomator2-driver/compare/v10.12.4...v10.12.5) (2026-12-27)

### Bug Fixes

* do not use the MJPEG stream for screenshots of another display ([#1145](https://github.com/appium/appium-uiautomator2-driver/issues/1145)) ([7806b2b](https://github.com/appium/appium-uiautomator2-driver/commit/7806b2bb059e61c006150a6e6a2dacba8b0a4894))

## [10.12.4](https://github.com/appium/appium-uiautomator2-driver/compare/v10.12.3...v10.12.4) (2026-12-26)

### Bug Fixes

* use the current status bar height for the viewport rect ([#1144](https://github.com/appium/appium-uiautomator2-driver/issues/1144)) ([cc5a24f](https://github.com/appium/appium-uiautomator2-driver/commit/cc5a24f0ea043a6b11963f75dd1b346a4ec40d4a))

## [10.12.3](https://github.com/appium/appium-uiautomator2-driver/compare/v10.12.2...v10.12.3) (2026-12-26)

### Bug Fixes

* crop viewport screenshots taken from a scaled MJPEG stream ([#1141](https://github.com/appium/appium-uiautomator2-driver/issues/1141)) ([35a5878](https://github.com/appium/appium-uiautomator2-driver/commit/35a587899772c5695abb099a2675bb6934ee8132))

### Code Refactoring

* centralize parent session cleanup during UiAutomator2 teardown ([#1143](https://github.com/appium/appium-uiautomator2-driver/issues/1143)) ([e356be2](https://github.com/appium/appium-uiautomator2-driver/commit/e356be29c5afecb5941fbcd165c3f3dd42e3654b))

## [10.12.2](https://github.com/appium/appium-uiautomator2-driver/compare/v10.12.1...v10.12.2) (2026-12-26)

### Bug Fixes

* finalize the UiAutomator2 session when device cleanup fails ([#1125](https://github.com/appium/appium-uiautomator2-driver/issues/1125)) ([5f94faa](https://github.com/appium/appium-uiautomator2-driver/commit/5f94faa41e2d37bf6526a5416e50f0cd9c36c834))

## [10.12.1](https://github.com/appium/appium-uiautomator2-driver/compare/v10.12.0...v10.12.1) (2026-12-26)

### Bug Fixes

* preserve exception headers and causes in instrumentation startup errors ([#1142](https://github.com/appium/appium-uiautomator2-driver/issues/1142)) ([ea60686](https://github.com/appium/appium-uiautomator2-driver/commit/ea606869c3d2bf14571fcaa2fe4bde4f4ed15418))

## [10.12.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.11.0...v10.12.0) (2026-12-24)

### Features

* provide actionable hints for known instrumentation startup failures ([#1135](https://github.com/appium/appium-uiautomator2-driver/issues/1135)) ([28d5954](https://github.com/appium/appium-uiautomator2-driver/commit/28d59547af28081ee912e53f5f5928ad6320108d))

## [10.11.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.10.1...v10.11.0) (2026-12-24)

### Features

* report the running UiAutomator2 server version during session startup ([#1134](https://github.com/appium/appium-uiautomator2-driver/issues/1134)) ([3548c8b](https://github.com/appium/appium-uiautomator2-driver/commit/3548c8b004a3a1f7ed9647ad8e41e7cfb3d76ee1))

## [10.10.1](https://github.com/appium/appium-uiautomator2-driver/compare/v10.10.0...v10.10.1) (2026-12-24)

### Bug Fixes

* include instrumentation output in server startup errors ([#1133](https://github.com/appium/appium-uiautomator2-driver/issues/1133)) ([280ee9c](https://github.com/appium/appium-uiautomator2-driver/commit/280ee9c6d584f54727831b40cc016da6c518c2c0))

## [10.10.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.9.1...v10.10.0) (2026-12-23)

### Features

* bump appium-uiautomator2-server to ^11.9.0 and document emulateLegacyWebNames ([#1138](https://github.com/appium/appium-uiautomator2-driver/issues/1138)) ([e34f69b](https://github.com/appium/appium-uiautomator2-driver/commit/e34f69b3bdd51a9e611807d4246f1955fb52995b))

## [10.9.1](https://github.com/appium/appium-uiautomator2-driver/compare/v10.9.0...v10.9.1) (2026-12-23)

### Bug Fixes

* handle rotation and IME commands in a web context ([#1136](https://github.com/appium/appium-uiautomator2-driver/issues/1136)) ([e8c51fb](https://github.com/appium/appium-uiautomator2-driver/commit/e8c51fbd9da85e9f54d216a84f1c2494e25b18cd))

## [10.9.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.8...v10.9.0) (2026-12-23)

### Features

* bump appium-uiautomator2-server to ^11.8.0 and document elementsCacheOverflowPolicy ([#1137](https://github.com/appium/appium-uiautomator2-driver/issues/1137)) ([3f2b9c7](https://github.com/appium/appium-uiautomator2-driver/commit/3f2b9c7c2f597bb01e7ffb592c9c988ea8fb30e2))

## [10.8.8](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.7...v10.8.8) (2026-12-18)

### Miscellaneous Chores

* **deps:** bump appium-uiautomator2-server to ^11.7.14 ([#1128](https://github.com/appium/appium-uiautomator2-driver/issues/1128)) ([6a54a8f](https://github.com/appium/appium-uiautomator2-driver/commit/6a54a8f5248a873e93d4182d30f9d530fc66478c))

## [10.8.7](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.6...v10.8.7) (2026-12-17)

### Bug Fixes

* **deps:** bump appium-adb to v18 and appium-android-driver to v17 ([#1126](https://github.com/appium/appium-uiautomator2-driver/issues/1126)) ([3a0cb35](https://github.com/appium/appium-uiautomator2-driver/commit/3a0cb352fb48600d22e94025a43e42399192b127))

## [10.8.6](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.5...v10.8.6) (2026-12-14)

### Bug Fixes

* return a list when finding elements with the first visible child selector ([#1121](https://github.com/appium/appium-uiautomator2-driver/issues/1121)) ([e285686](https://github.com/appium/appium-uiautomator2-driver/commit/e28568612d739e7da22fa6220cbad8efd762699c))

## [10.8.5](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.4...v10.8.5) (2026-12-12)

### Bug Fixes

* find displays without identification data in mobile: screenshots ([#1116](https://github.com/appium/appium-uiautomator2-driver/issues/1116)) ([2b3370f](https://github.com/appium/appium-uiautomator2-driver/commit/2b3370f5dca14f31fac2614ffffb0d95cace4b32))

## [10.8.4](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.3...v10.8.4) (2026-12-12)

### Bug Fixes

* emit every MJPEG frame wherever the stream is split ([#1111](https://github.com/appium/appium-uiautomator2-driver/issues/1111)) ([7c0ea7e](https://github.com/appium/appium-uiautomator2-driver/commit/7c0ea7e900dfa647d8424934643b4acdc87ace0b))

## [10.8.3](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.2...v10.8.3) (2026-12-12)

### Bug Fixes

* replace only an exact scrollable view XPath with a predicate string ([#1118](https://github.com/appium/appium-uiautomator2-driver/issues/1118)) ([b85573a](https://github.com/appium/appium-uiautomator2-driver/commit/b85573a6394a352bcec5f28ba774fe99f0506c54))

## [10.8.2](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.1...v10.8.2) (2026-12-11)

### Miscellaneous Chores

* add an architecture model and baseline checked by archward ([#1119](https://github.com/appium/appium-uiautomator2-driver/issues/1119)) ([7e998f7](https://github.com/appium/appium-uiautomator2-driver/commit/7e998f7b406a97b8b52be1255d5b358d62c00474))

## [10.8.1](https://github.com/appium/appium-uiautomator2-driver/compare/v10.8.0...v10.8.1) (2026-12-11)

### Bug Fixes

* reject CSS index and instance values that are not whole numbers ([#1115](https://github.com/appium/appium-uiautomator2-driver/issues/1115)) ([84dc0ad](https://github.com/appium/appium-uiautomator2-driver/commit/84dc0adad9da47ad7a610cb5f970b5666337b6bd))

## [10.8.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.7.1...v10.8.0) (2026-12-10)

### Features

* declare the BiDi events of the driver ([#1117](https://github.com/appium/appium-uiautomator2-driver/issues/1117)) ([504261a](https://github.com/appium/appium-uiautomator2-driver/commit/504261aeb590e5754ccd9d91125a2ccbe353e628))

## [10.7.1](https://github.com/appium/appium-uiautomator2-driver/compare/v10.7.0...v10.7.1) (2026-12-09)

### Bug Fixes

* measure ancestor frames to their content box in viewportElementRect ([#1113](https://github.com/appium/appium-uiautomator2-driver/issues/1113)) ([ddf4ad0](https://github.com/appium/appium-uiautomator2-driver/commit/ddf4ad02725310bdf6ab639aab068fcec87df83f))

## [10.7.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.6.0...v10.7.0) (2026-12-07)

### Features

* support wildcard patterns in local app capability paths ([#1103](https://github.com/appium/appium-uiautomator2-driver/issues/1103)) ([ce7b4c4](https://github.com/appium/appium-uiautomator2-driver/commit/ce7b4c45edb1014433fcac459b44fa77e5996fd3))

## [10.6.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.5.0...v10.6.0) (2026-12-06)

### Features

* support the wheel input source in W3C actions ([#1106](https://github.com/appium/appium-uiautomator2-driver/issues/1106)) ([821aaf4](https://github.com/appium/appium-uiautomator2-driver/commit/821aaf43c84e6f8fbbbc91144e9b694b60f13430))

## [10.5.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.4.3...v10.5.0) (2026-12-06)

### Features

* add mobile: shake for emulators ([#1100](https://github.com/appium/appium-uiautomator2-driver/issues/1100)) ([21d6140](https://github.com/appium/appium-uiautomator2-driver/commit/21d614005c31221d11477c72ad54bb8b24f11793))

## [10.4.3](https://github.com/appium/appium-uiautomator2-driver/compare/v10.4.2...v10.4.3) (2026-12-04)

### Miscellaneous Chores

* bump appium-android-driver to ^16.2.0 and document mobile: sensorGet ([#1101](https://github.com/appium/appium-uiautomator2-driver/issues/1101)) ([0b69a40](https://github.com/appium/appium-uiautomator2-driver/commit/0b69a400c100f297a4d9065e25a68517ae8a7705))

## [10.4.2](https://github.com/appium/appium-uiautomator2-driver/compare/v10.4.1...v10.4.2) (2026-12-02)

### Miscellaneous Chores

* bump appium-android-driver to ^16.1.9 and deprecate screen streaming docs ([#1098](https://github.com/appium/appium-uiautomator2-driver/issues/1098)) ([a5f5dc2](https://github.com/appium/appium-uiautomator2-driver/commit/a5f5dc2db9f103553c086310d4c860bff6422e15))

## [10.4.1](https://github.com/appium/appium-uiautomator2-driver/compare/v10.4.0...v10.4.1) (2026-11-27)

### Miscellaneous Chores

* bump @appium/types to v3 ([#1097](https://github.com/appium/appium-uiautomator2-driver/issues/1097)) ([5eabba0](https://github.com/appium/appium-uiautomator2-driver/commit/5eabba036f4a02de429087cb7393d124f5e3fa67))

## [10.4.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.3.0...v10.4.0) (2026-11-25)

### Features

* convert CSS selectors to class chain instead of UiSelector ([#1095](https://github.com/appium/appium-uiautomator2-driver/issues/1095)) ([ae41526](https://github.com/appium/appium-uiautomator2-driver/commit/ae41526d2a32af5f10d2f6acd0ab3a9756f9a8ee))

## [10.3.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.2.0...v10.3.0) (2026-11-24)

### Features

* add a gesture-based mobile: scroll and a guide on migrating from UiScrollable ([#1091](https://github.com/appium/appium-uiautomator2-driver/issues/1091)) ([0a3992b](https://github.com/appium/appium-uiautomator2-driver/commit/0a3992b28e63f49aa53617624b1a904a4c0ec1a5))

## [10.2.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.1.0...v10.2.0) (2026-11-24)

### Features

* support the -android predicate string locator strategy ([#1094](https://github.com/appium/appium-uiautomator2-driver/issues/1094)) ([1dde3ca](https://github.com/appium/appium-uiautomator2-driver/commit/1dde3ca9666fff5473fac8f5101fec6cac6be0f4))

## [10.1.0](https://github.com/appium/appium-uiautomator2-driver/compare/v10.0.0...v10.1.0) (2026-11-23)

### Features

* support the -android class chain locator strategy ([#1093](https://github.com/appium/appium-uiautomator2-driver/issues/1093)) ([0ce561f](https://github.com/appium/appium-uiautomator2-driver/commit/0ce561f9fe36128ffd182cf5af4c9c7c685f1de0))

### Bug Fixes

* **driver:** reserve system ports on the ADB server ([#1088](https://github.com/appium/appium-uiautomator2-driver/issues/1088)) ([1b4c1b4](https://github.com/appium/appium-uiautomator2-driver/commit/1b4c1b48b472cd6f19e6a5f1e28aea818740a02a))

## [10.0.0](https://github.com/appium/appium-uiautomator2-driver/compare/v9.3.0...v10.0.0) (2026-11-22)

### ⚠ BREAKING CHANGES

* ChromeDriver and Microsoft Edge WebDriver executables are verified against a
SHA-256 allowlist before they are run. Custom or unlisted executables are rejected unless the
chromedriver_allow_any_executable server feature is enabled.

### Features

* bump appium-android-driver to v16 with ChromeDriver executable verification ([#1092](https://github.com/appium/appium-uiautomator2-driver/issues/1092)) ([53699d3](https://github.com/appium/appium-uiautomator2-driver/commit/53699d34cb558dbc082a26c6a566dcaf5e1cccb3))

## [9.3.0](https://github.com/appium/appium-uiautomator2-driver/compare/v9.2.2...v9.3.0) (2026-11-20)

### Features

* add handling for new rotation/context routes ([#1090](https://github.com/appium/appium-uiautomator2-driver/issues/1090)) ([6d97402](https://github.com/appium/appium-uiautomator2-driver/commit/6d974026a16dce6cff5e035c066d85e8e509373e))

## [9.2.2](https://github.com/appium/appium-uiautomator2-driver/compare/v9.2.1...v9.2.2) (2026-11-18)

### Miscellaneous Chores

* **deps:** bump @appium/css-locator-to-native from 1.0.7 to 2.0.1 ([#1086](https://github.com/appium/appium-uiautomator2-driver/issues/1086)) ([f87defb](https://github.com/appium/appium-uiautomator2-driver/commit/f87defbe537a901f828adbdf2b9c2278c559a307))

## [9.2.1](https://github.com/appium/appium-uiautomator2-driver/compare/v9.2.0...v9.2.1) (2026-11-16)

### Miscellaneous Chores

* **deps:** bump asyncbox from 6.6.1 to 7.0.0 ([#1084](https://github.com/appium/appium-uiautomator2-driver/issues/1084)) ([4f77743](https://github.com/appium/appium-uiautomator2-driver/commit/4f77743332855cbad2cfea81e4103beeb1a5ea03))

## [9.2.0](https://github.com/appium/appium-uiautomator2-driver/compare/v9.1.0...v9.2.0) (2026-11-15)

### Features

* stream the screen media over BiDi ([#1083](https://github.com/appium/appium-uiautomator2-driver/issues/1083)) ([5d835d3](https://github.com/appium/appium-uiautomator2-driver/commit/5d835d32516ef54641bc0310c852169d89e92876))

## [9.1.0](https://github.com/appium/appium-uiautomator2-driver/compare/v9.0.3...v9.1.0) (2026-11-13)

### Features

* add enableAccessibilityEventsService capability ([#1080](https://github.com/appium/appium-uiautomator2-driver/issues/1080)) ([e80b86c](https://github.com/appium/appium-uiautomator2-driver/commit/e80b86cde7a48f794b64f6ccb31020c34fb8741c))

### Code Refactoring

* use port helpers from appium/support instead of portscanner ([#1082](https://github.com/appium/appium-uiautomator2-driver/issues/1082)) ([911af30](https://github.com/appium/appium-uiautomator2-driver/commit/911af30ae7b490ac93da36ccb576993791522cc1))

## [9.0.3](https://github.com/appium/appium-uiautomator2-driver/compare/v9.0.2...v9.0.3) (2026-11-13)

### Miscellaneous Chores

* **deps:** bump appium to 4.0.0-beta.8 ([#1081](https://github.com/appium/appium-uiautomator2-driver/issues/1081)) ([325440f](https://github.com/appium/appium-uiautomator2-driver/commit/325440f35052f0c8dc9b9c27cbfce05e8dc0fd46))

## [9.0.2](https://github.com/appium/appium-uiautomator2-driver/compare/v9.0.1...v9.0.2) (2026-11-11)

### Miscellaneous Chores

* **deps:** bump appium-adb, appium-android-driver, appium-uiautomator2-server and io.appium.settings ([#1079](https://github.com/appium/appium-uiautomator2-driver/issues/1079)) ([1f70b9e](https://github.com/appium/appium-uiautomator2-driver/commit/1f70b9e35e4312c42d90169e5b5270db07dc3216))

## [9.0.1](https://github.com/appium/appium-uiautomator2-driver/compare/v9.0.0...v9.0.1) (2026-11-01)

### Miscellaneous Chores

* **deps-dev:** bump webdriverio from 9.32.0 to 10.1.0 ([#1073](https://github.com/appium/appium-uiautomator2-driver/issues/1073)) ([8af7051](https://github.com/appium/appium-uiautomator2-driver/commit/8af705168fa7d94eb9974e60d99186ebead77e81))

## [9.0.0](https://github.com/appium/appium-uiautomator2-driver/compare/v8.7.3...v9.0.0) (2026-11-01)

### ⚠ BREAKING CHANGES

* requires Appium >=4.0.0-beta.0 and drops Node 20 support
(minimum is now ^22.22.2 || ^24.15.0 || >=26.0.0), matching Appium 4's own
minimum supported Node engine. Also requires appium-android-driver

### Features

* target Appium 4 beta ([#1048](https://github.com/appium/appium-uiautomator2-driver/issues/1048)) ([add442c](https://github.com/appium/appium-uiautomator2-driver/commit/add442c5b5e626a4f742bb4800f1fc61f95cbcf7))

### Bug Fixes

* Bring back autoLaunch cap ([#1053](https://github.com/appium/appium-uiautomator2-driver/issues/1053)) ([a89c10e](https://github.com/appium/appium-uiautomator2-driver/commit/a89c10e65df0e26d50be12a56eba79e6b5f4930b))
* Drop obsolete sessions from the server list on IPC session claim ([#1052](https://github.com/appium/appium-uiautomator2-driver/issues/1052)) ([390f9b0](https://github.com/appium/appium-uiautomator2-driver/commit/390f9b0a290008ea44bd31384e5c87ccd84c7c52))

### Miscellaneous Chores

* Bump Appium monorepo packages to latest betas and fix lint warnings ([#1050](https://github.com/appium/appium-uiautomator2-driver/issues/1050)) ([b6aa938](https://github.com/appium/appium-uiautomator2-driver/commit/b6aa93808f61d05b7cebedb19e776bb63ab5d562))
* bump appium-android-driver to v15 ([0e7102c](https://github.com/appium/appium-uiautomator2-driver/commit/0e7102c8a0d48a196275ee6ddccd6c4944782e06))
* replace unzipper with @appium/support zip helpers ([#1069](https://github.com/appium/appium-uiautomator2-driver/issues/1069)) ([60c8601](https://github.com/appium/appium-uiautomator2-driver/commit/60c86015f602d21b3d8eaafced8b441a20c6f3a5))

### Code Refactoring

* attach commands via prototype to allow overrides in descendants ([#1055](https://github.com/appium/appium-uiautomator2-driver/issues/1055)) ([51720b2](https://github.com/appium/appium-uiautomator2-driver/commit/51720b2e1b0ff6713c57e1b1e2f1ff4a99dee92a))

## [8.7.3](https://github.com/appium/appium-uiautomator2-driver/compare/v8.7.2...v8.7.3) (2026-10-28)

### Bug Fixes

* bump server to 10.7.6 to fix [#988](https://github.com/appium/appium-uiautomator2-driver/issues/988) ([#1071](https://github.com/appium/appium-uiautomator2-driver/issues/1071)) ([bf13583](https://github.com/appium/appium-uiautomator2-driver/commit/bf13583bbb4cc50722e83a8ca98427129b48fdfd))

## [8.7.2](https://github.com/appium/appium-uiautomator2-driver/compare/v8.7.1...v8.7.2) (2026-10-27)

### Miscellaneous Chores

* dummy new line to kick a release again ([#1068](https://github.com/appium/appium-uiautomator2-driver/issues/1068)) ([3ea9527](https://github.com/appium/appium-uiautomator2-driver/commit/3ea9527a462fef830e9487a44057cd72c117489e))

## [8.7.1](https://github.com/appium/appium-uiautomator2-driver/compare/v8.7.0...v8.7.1) (2026-10-26)

### Miscellaneous Chores

* dummy new line to kick a release ([#1067](https://github.com/appium/appium-uiautomator2-driver/issues/1067)) ([8cc9d94](https://github.com/appium/appium-uiautomator2-driver/commit/8cc9d94629826f8f499d11a24178bedb5ed7066e))

## [8.7.0](https://github.com/appium/appium-uiautomator2-driver/compare/v8.6.4...v8.7.0) (2026-09-14)

### Features

* Expose webview on-screen rect via mobile: getContexts ([#1047](https://github.com/appium/appium-uiautomator2-driver/issues/1047)) ([ed885e5](https://github.com/appium/appium-uiautomator2-driver/commit/ed885e5091356ca020b2734999f9e1f2617d1041))

## [8.6.4](https://github.com/appium/appium-uiautomator2-driver/compare/v8.6.3...v8.6.4) (2026-09-12)

### Miscellaneous Chores

* Add 'sharp' to unbundled-packages in publish workflow ([77427c4](https://github.com/appium/appium-uiautomator2-driver/commit/77427c402f6851bac5af260614d8d2bfe691a2c8))

## [8.6.3](https://github.com/appium/appium-uiautomator2-driver/compare/v8.6.2...v8.6.3) (2026-09-10)

### Miscellaneous Chores

* Tune release script ([8075656](https://github.com/appium/appium-uiautomator2-driver/commit/8075656241cddd08a7402b1c41ea9e2d959d71be))

## [8.6.2](https://github.com/appium/appium-uiautomator2-driver/compare/v8.6.1...v8.6.2) (2026-09-10)

### Miscellaneous Chores

* **ci:** publish via bundled dependencies instead of npm-shrinkwrap ([#1046](https://github.com/appium/appium-uiautomator2-driver/issues/1046)) ([3a4087a](https://github.com/appium/appium-uiautomator2-driver/commit/3a4087a98f7badde6ba7adb26fce8310a0855d14))

## [8.6.1](https://github.com/appium/appium-uiautomator2-driver/compare/v8.6.0...v8.6.1) (2026-09-05)

### Miscellaneous Chores

* mark the deprecated BaseDriver.getSession ([#1045](https://github.com/appium/appium-uiautomator2-driver/issues/1045)) ([fe38ed5](https://github.com/appium/appium-uiautomator2-driver/commit/fe38ed59c944bbc5495484754e00408ec7cff8c6))

## [8.6.0](https://github.com/appium/appium-uiautomator2-driver/compare/v8.5.2...v8.6.0) (2026-09-04)

### Features

* add mobile: viewportElementRect to translate web element rects to native coordinates ([#1044](https://github.com/appium/appium-uiautomator2-driver/issues/1044)) ([0469f41](https://github.com/appium/appium-uiautomator2-driver/commit/0469f41ba37fd9dbc0a96bdeb80ec557cf5ffaa0))

## [8.5.2](https://github.com/appium/appium-uiautomator2-driver/compare/v8.5.1...v8.5.2) (2026-09-01)

### Bug Fixes

* stop using deprecated appium/support imageUtil, rely on local sharp ([#1040](https://github.com/appium/appium-uiautomator2-driver/issues/1040)) ([56980b3](https://github.com/appium/appium-uiautomator2-driver/commit/56980b39635333e2d4b883d4457f8bbbbd9e905e))

## [8.5.1](https://github.com/appium/appium-uiautomator2-driver/compare/v8.5.0...v8.5.1) (2026-09-01)

### Miscellaneous Chores

* bump support-related dependencies ([#1039](https://github.com/appium/appium-uiautomator2-driver/issues/1039)) ([e354d26](https://github.com/appium/appium-uiautomator2-driver/commit/e354d26e6c5288dd42058c1d8ac6dfa51c274216))

## [8.5.0](https://github.com/appium/appium-uiautomator2-driver/compare/v8.4.0...v8.5.0) (2026-08-21)

### Features

* Perform declaredOrientation api plumbing and update documentation ([#1036](https://github.com/appium/appium-uiautomator2-driver/issues/1036)) ([9a60ccd](https://github.com/appium/appium-uiautomator2-driver/commit/9a60ccda9e4a960aa19c70ddc45676b0a2dc847f))

## [8.4.0](https://github.com/appium/appium-uiautomator2-driver/compare/v8.3.0...v8.4.0) (2026-08-12)

### Features

* bump minimum appium-uiautomator2-server version and document mapTestTagToResourceId setting ([#1035](https://github.com/appium/appium-uiautomator2-driver/issues/1035)) ([d5f4d77](https://github.com/appium/appium-uiautomator2-driver/commit/d5f4d773df653a627ed3dbc9dc68f61545442520))

## [8.3.0](https://github.com/appium/appium-uiautomator2-driver/compare/v8.2.2...v8.3.0) (2026-08-12)

### Features

* bump minimum appium-uiautomator2-server version and document collection attributes ([#1034](https://github.com/appium/appium-uiautomator2-driver/issues/1034)) ([ee6979a](https://github.com/appium/appium-uiautomator2-driver/commit/ee6979a840adbc3a287566a3c67550df4829a737))

### Miscellaneous Chores

* rename safe occurrences of JWProxy ([#1032](https://github.com/appium/appium-uiautomator2-driver/issues/1032)) ([0ea46a3](https://github.com/appium/appium-uiautomator2-driver/commit/0ea46a3b4f06992ba2417c988be5d4be5a97ad0e))

## [8.2.2](https://github.com/appium/appium-uiautomator2-driver/compare/v8.2.1...v8.2.2) (2026-07-29)

### Miscellaneous Chores

* Drop chai ([#1031](https://github.com/appium/appium-uiautomator2-driver/issues/1031)) ([06494be](https://github.com/appium/appium-uiautomator2-driver/commit/06494be71f06070f05e75a77d23a1f0147116764))

## [8.2.1](https://github.com/appium/appium-uiautomator2-driver/compare/v8.2.0...v8.2.1) (2026-07-29)

### Miscellaneous Chores

* Integrate oxc and release configs ([#1030](https://github.com/appium/appium-uiautomator2-driver/issues/1030)) ([31ef9f7](https://github.com/appium/appium-uiautomator2-driver/commit/31ef9f741d5be008fb607638fecc00a8ae69ded3))

## [8.2.0](https://github.com/appium/appium-uiautomator2-driver/compare/v8.1.2...v8.2.0) (2026-07-27)

### Features

* Isolate MJPEG helpers in the driver ([#1028](https://github.com/appium/appium-uiautomator2-driver/issues/1028)) ([f32c5b7](https://github.com/appium/appium-uiautomator2-driver/commit/f32c5b7c5a7bff1918ed19ccdf3db56a326c30cb))

## [8.1.2](https://github.com/appium/appium-uiautomator2-driver/compare/v8.1.1...v8.1.2) (2026-07-23)

### Miscellaneous Chores

* Bump android driver ([4c18b63](https://github.com/appium/appium-uiautomator2-driver/commit/4c18b63f195006a13ec1519743d10ff9fc1eee4a))

## [8.1.1](https://github.com/appium/appium-uiautomator2-driver/compare/v8.1.0...v8.1.1) (2026-07-22)

### Miscellaneous Chores

* Bump appium-android-driver ([#1024](https://github.com/appium/appium-uiautomator2-driver/issues/1024)) ([8148fc0](https://github.com/appium/appium-uiautomator2-driver/commit/8148fc0333a9ae1e88c53b45c6475f3c508dc268))

## [8.1.0](https://github.com/appium/appium-uiautomator2-driver/compare/v8.0.1...v8.1.0) (2026-07-04)

### Features

* bump android driver to support chromedriverGrantPermissions ([5eb3016](https://github.com/appium/appium-uiautomator2-driver/commit/5eb30163b9555f73745ded908b28e3b28fc119bb))

## [8.0.1](https://github.com/appium/appium-uiautomator2-driver/compare/v8.0.0...v8.0.1) (2026-07-01)

### Miscellaneous Chores

* downgrade conventional-changelog-conventionalcommits to v9 ([#1016](https://github.com/appium/appium-uiautomator2-driver/issues/1016)) ([00a56e9](https://github.com/appium/appium-uiautomator2-driver/commit/00a56e95fd98615f1cdf94cf044324a59187ad81))

## [8.0.0](https://github.com/appium/appium-uiautomator2-driver/compare/v7.6.2...v8.0.0) (2026-06-26)

### ⚠ BREAKING CHANGES

* This package now publishes as ESM only. CommonJS require('appium-uiautomator2-driver') consumers must migrate to ESM import.

### Features

* Migrate package to ESM ([#1013](https://github.com/appium/appium-uiautomator2-driver/issues/1013)) ([036c896](https://github.com/appium/appium-uiautomator2-driver/commit/036c896b577265bfdf4c9912bf97c8dc4f988107))

## [7.6.2](https://github.com/appium/appium-uiautomator2-driver/compare/v7.6.1...v7.6.2) (2026-06-19)

### Miscellaneous Chores

* **deps-dev:** bump @types/node from 25.9.4 to 26.0.0 ([#1011](https://github.com/appium/appium-uiautomator2-driver/issues/1011)) ([6783d39](https://github.com/appium/appium-uiautomator2-driver/commit/6783d39dafe7d79ab0b4d5ad43f11004f9e745bb))

## [7.6.1](https://github.com/appium/appium-uiautomator2-driver/compare/v7.6.0...v7.6.1) (2026-06-09)

### Miscellaneous Chores

* Refactor css locator transformer ([#1009](https://github.com/appium/appium-uiautomator2-driver/issues/1009)) ([cba226a](https://github.com/appium/appium-uiautomator2-driver/commit/cba226a075cac199e7df3183f34e7266e1b51e19))

## [7.6.0](https://github.com/appium/appium-uiautomator2-driver/compare/v7.5.2...v7.6.0) (2026-06-04)

### Features

* Automatically terminate obsolete sessions using device id to be claimed by the current one ([#1006](https://github.com/appium/appium-uiautomator2-driver/issues/1006)) ([9f71e9f](https://github.com/appium/appium-uiautomator2-driver/commit/9f71e9f0d072dce2ec049fa219f57feb660c8bf6))

## [7.5.2](https://github.com/appium/appium-uiautomator2-driver/compare/v7.5.1...v7.5.2) (2026-05-24)

### Miscellaneous Chores

* Bump uia2-server ([#1004](https://github.com/appium/appium-uiautomator2-driver/issues/1004)) ([ce0d583](https://github.com/appium/appium-uiautomator2-driver/commit/ce0d5836c1ccd9f79335112c7b19b68e2502298c))

## [7.5.1](https://github.com/appium/appium-uiautomator2-driver/compare/v7.5.0...v7.5.1) (2026-05-21)

### Miscellaneous Chores

* Bump appium-adb to version 15 ([#1003](https://github.com/appium/appium-uiautomator2-driver/issues/1003)) ([64c39df](https://github.com/appium/appium-uiautomator2-driver/commit/64c39df963f7e0339b8445c5af3cc28a4643d647))

## [7.5.0](https://github.com/appium/appium-uiautomator2-driver/compare/v7.4.0...v7.5.0) (2026-05-19)

### Features

* Refactor driver helpers to mixins ([#1002](https://github.com/appium/appium-uiautomator2-driver/issues/1002)) ([32de026](https://github.com/appium/appium-uiautomator2-driver/commit/32de0263706566a47d10870a97080186a87ffdcd))

## [7.4.0](https://github.com/appium/appium-uiautomator2-driver/compare/v7.3.0...v7.4.0) (2026-05-14)

### Features

* Ditch lodash ([#1001](https://github.com/appium/appium-uiautomator2-driver/issues/1001)) ([d89d7ae](https://github.com/appium/appium-uiautomator2-driver/commit/d89d7ae774f4f2895d06dd704284828e35f88691))

## [7.3.0](https://github.com/appium/appium-uiautomator2-driver/compare/v7.2.3...v7.3.0) (2026-05-13)

### Features

* Enable strict TS mode ([#1000](https://github.com/appium/appium-uiautomator2-driver/issues/1000)) ([6f6cde0](https://github.com/appium/appium-uiautomator2-driver/commit/6f6cde08efb6b7f5669850a83c8115fd0cc363f2))

## [7.2.3](https://github.com/appium/appium-uiautomator2-driver/compare/v7.2.2...v7.2.3) (2026-05-11)

### Miscellaneous Chores

* **deps:** bump appium-uiautomator2-server from 9.11.2 to 10.0.1 ([#999](https://github.com/appium/appium-uiautomator2-driver/issues/999)) ([396be93](https://github.com/appium/appium-uiautomator2-driver/commit/396be93562fd24518a4e43c402daf4aa81640cff))

## [7.2.2](https://github.com/appium/appium-uiautomator2-driver/compare/v7.2.1...v7.2.2) (2026-05-07)

### Miscellaneous Chores

* add new line in readme to kick a new release with the latest deps ([66a5302](https://github.com/appium/appium-uiautomator2-driver/commit/66a53027cbbbd7b4ab1335f58c43ecc38e81a0c7))

## [7.2.1](https://github.com/appium/appium-uiautomator2-driver/compare/v7.2.0...v7.2.1) (2026-05-06)

### Miscellaneous Chores

* **deps-dev:** bump sinon from 21.1.2 to 22.0.0 ([#997](https://github.com/appium/appium-uiautomator2-driver/issues/997)) ([2ba9f36](https://github.com/appium/appium-uiautomator2-driver/commit/2ba9f36a05f6f56b8a951055fcfaa0320a67832b))

## [7.2.0](https://github.com/appium/appium-uiautomator2-driver/compare/v7.1.2...v7.2.0) (2026-05-03)

### Features

* Ditch bluebird ([#996](https://github.com/appium/appium-uiautomator2-driver/issues/996)) ([68a290e](https://github.com/appium/appium-uiautomator2-driver/commit/68a290e08967430665077c0fa7aef75cc3a49323))

## [7.1.2](https://github.com/appium/appium-uiautomator2-driver/compare/v7.1.1...v7.1.2) (2026-04-10)

### Miscellaneous Chores

* **deps-dev:** bump typescript from 5.9.3 to 6.0.2 ([#991](https://github.com/appium/appium-uiautomator2-driver/issues/991)) ([5fbcd6f](https://github.com/appium/appium-uiautomator2-driver/commit/5fbcd6f4d1d8bb3cc9d61208707eccd627b14042))

## [7.1.1](https://github.com/appium/appium-uiautomator2-driver/compare/v7.1.0...v7.1.1) (2026-04-09)

### Bug Fixes

* build ([#994](https://github.com/appium/appium-uiautomator2-driver/issues/994)) ([061384e](https://github.com/appium/appium-uiautomator2-driver/commit/061384e962887d0af211deab694d8acad988829c))

### Miscellaneous Chores

* Bump android driver ([c4f0ac1](https://github.com/appium/appium-uiautomator2-driver/commit/c4f0ac1979878991aa9d4b5b9414a3de4c73b0ef))

## [7.1.0](https://github.com/appium/appium-uiautomator2-driver/compare/v7.0.0...v7.1.0) (2026-03-24)

### Features

* add mobile: setStylusHandwriting behind a security flag ([#990](https://github.com/appium/appium-uiautomator2-driver/issues/990)) ([0c42ef6](https://github.com/appium/appium-uiautomator2-driver/commit/0c42ef6230cb0889f3e08789c7bcff92031dafc0))

## [7.0.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.9.3...v7.0.0) (2026-02-20)

### ⚠ BREAKING CHANGES

* modify the mobile:listApps style to follow XCUITest driver format

### Bug Fixes

* modify the format of listApps to follow xcuitest format ([#986](https://github.com/appium/appium-uiautomator2-driver/issues/986)) ([f163507](https://github.com/appium/appium-uiautomator2-driver/commit/f1635079e3c495e7f5b68850781f907ed7fccae6))

## [6.9.3](https://github.com/appium/appium-uiautomator2-driver/compare/v6.9.2...v6.9.3) (2026-02-20)

### Reverts

* Revert "fix: modify the format of listApps to follow xcuitest format ([#983](https://github.com/appium/appium-uiautomator2-driver/issues/983))" ([#985](https://github.com/appium/appium-uiautomator2-driver/issues/985)) ([d5574c9](https://github.com/appium/appium-uiautomator2-driver/commit/d5574c9b522f1adf5cabdc3baed73bfbac1582cb))

## [6.9.2](https://github.com/appium/appium-uiautomator2-driver/compare/v6.9.1...v6.9.2) (2026-02-20)

### Bug Fixes

* modify the format of listApps to follow xcuitest format ([#983](https://github.com/appium/appium-uiautomator2-driver/issues/983)) ([d1e3528](https://github.com/appium/appium-uiautomator2-driver/commit/d1e35280ba392de0e491bbe3f5143ec3adefaebe))

## [6.9.1](https://github.com/appium/appium-uiautomator2-driver/compare/v6.9.0...v6.9.1) (2026-02-19)

### Miscellaneous Chores

* Set minimum axios dependency version to 1.13.5 ([f05897e](https://github.com/appium/appium-uiautomator2-driver/commit/f05897ee49bc23c9f0789b86b17eed3d5f934cb5))

## [6.9.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.8.2...v6.9.0) (2026-02-18)

### Features

* add mobile:listApps ([#982](https://github.com/appium/appium-uiautomator2-driver/issues/982)) ([b98268c](https://github.com/appium/appium-uiautomator2-driver/commit/b98268cfdb8cfd6bf1c8230576af732a2f343ebc))

## [6.8.2](https://github.com/appium/appium-uiautomator2-driver/compare/v6.8.1...v6.8.2) (2026-02-16)

### Bug Fixes

* format ([#981](https://github.com/appium/appium-uiautomator2-driver/issues/981)) ([d5bcefc](https://github.com/appium/appium-uiautomator2-driver/commit/d5bcefcfcf746eeadda7a249ac2ccdb03d58ccc8))

## [6.8.1](https://github.com/appium/appium-uiautomator2-driver/compare/v6.8.0...v6.8.1) (2026-02-13)

### Miscellaneous Chores

* Update appium-uiautomator2-server version to 9.11.1 ([87016a1](https://github.com/appium/appium-uiautomator2-driver/commit/87016a172143346a284f3a1ff2c47a8e7dc7d20b))

## [6.8.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.15...v6.8.0) (2026-02-02)

### Features

* Add `source` param to `mobile: pressKey` extension method ([#979](https://github.com/appium/appium-uiautomator2-driver/issues/979)) ([b1d0b21](https://github.com/appium/appium-uiautomator2-driver/commit/b1d0b2121f32dcfe561abfa4db0f627155c36274))

## [6.7.15](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.14...v6.7.15) (2026-01-30)

### Miscellaneous Chores

* Update appium-uiautomator2-server ([77f970c](https://github.com/appium/appium-uiautomator2-driver/commit/77f970c96d97c998792bb6586faa29790cb673f7))

## [6.7.14](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.13...v6.7.14) (2026-01-30)

### Miscellaneous Chores

* Update appium-uiautomator2-server version ([a06f196](https://github.com/appium/appium-uiautomator2-driver/commit/a06f196b22c326e7f23c8795fb270f6430756b96))

## [6.7.13](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.12...v6.7.13) (2026-01-28)

### Miscellaneous Chores

* **deps-dev:** bump @appium/eslint-config-appium-ts from 2.0.5 to 3.0.0 ([#978](https://github.com/appium/appium-uiautomator2-driver/issues/978)) ([09109a9](https://github.com/appium/appium-uiautomator2-driver/commit/09109a9f380d754551009498949197f256c117c1))

## [6.7.12](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.11...v6.7.12) (2026-01-27)

### Miscellaneous Chores

* **deps:** bump asyncbox from 4.1.1 to 6.0.1 ([#977](https://github.com/appium/appium-uiautomator2-driver/issues/977)) ([042c71b](https://github.com/appium/appium-uiautomator2-driver/commit/042c71b3afff181eacf1cd16c76a7f547221a605))

## [6.7.11](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.10...v6.7.11) (2026-01-23)

### Miscellaneous Chores

* Exclude tests from published dist ([4f2cf50](https://github.com/appium/appium-uiautomator2-driver/commit/4f2cf50716c87956d9b8654cca453dbbfb63b640))

## [6.7.10](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.9...v6.7.10) (2026-01-16)

### Miscellaneous Chores

* Update appium-android-driver to version 12.6.4 ([a67b51a](https://github.com/appium/appium-uiautomator2-driver/commit/a67b51a9c2f827c93bcee4af6de6b54f8a345598))

## [6.7.9](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.8...v6.7.9) (2026-01-13)

### Miscellaneous Chores

* Bump appium-android-driver ([92ff8c7](https://github.com/appium/appium-uiautomator2-driver/commit/92ff8c7cc94aa6dd595d40cfc97055998503f4a1))

## [6.7.8](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.7...v6.7.8) (2025-12-25)

### Miscellaneous Chores

* Migrate index to typescript ([#972](https://github.com/appium/appium-uiautomator2-driver/issues/972)) ([381fadd](https://github.com/appium/appium-uiautomator2-driver/commit/381fadd7b3e53ad7fa9bd16e8e60d563ebfc8c24))

## [6.7.7](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.6...v6.7.7) (2025-12-24)

### Miscellaneous Chores

* Migrate the rest of command modules to typescript ([#971](https://github.com/appium/appium-uiautomator2-driver/issues/971)) ([1e7606c](https://github.com/appium/appium-uiautomator2-driver/commit/1e7606ccc41b19ace7b7ced898329f84a4774280))

## [6.7.6](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.5...v6.7.6) (2025-12-23)

### Miscellaneous Chores

* Migrate various command modules to typescript (part 2) ([#970](https://github.com/appium/appium-uiautomator2-driver/issues/970)) ([976d79d](https://github.com/appium/appium-uiautomator2-driver/commit/976d79dcb122f5ba28128d16c7b90a5d37dc868f))

## [6.7.5](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.4...v6.7.5) (2025-12-22)

### Miscellaneous Chores

* **deps:** bump teen_process from 3.0.6 to 4.0.4 ([#969](https://github.com/appium/appium-uiautomator2-driver/issues/969)) ([ff5d39f](https://github.com/appium/appium-uiautomator2-driver/commit/ff5d39f24bba4295729e5ff3a1ed114dd6a349c0))

## [6.7.4](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.3...v6.7.4) (2025-12-22)

### Miscellaneous Chores

* Migrate various .js modules to typescript (part 1) ([#968](https://github.com/appium/appium-uiautomator2-driver/issues/968)) ([999aa17](https://github.com/appium/appium-uiautomator2-driver/commit/999aa17f09fc246c99d332583f6d55bd47df5e57))

## [6.7.3](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.2...v6.7.3) (2025-12-18)

### Miscellaneous Chores

* **deps:** bump asyncbox from 3.0.0 to 4.0.1 ([#967](https://github.com/appium/appium-uiautomator2-driver/issues/967)) ([38d3274](https://github.com/appium/appium-uiautomator2-driver/commit/38d3274969194660bbfb5fef5245f9aef0ca49c9))

## [6.7.2](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.1...v6.7.2) (2025-12-17)

### Miscellaneous Chores

* **deps-dev:** bump @types/node from 24.10.4 to 25.0.3 ([#966](https://github.com/appium/appium-uiautomator2-driver/issues/966)) ([d1c5007](https://github.com/appium/appium-uiautomator2-driver/commit/d1c5007adc2157145bfbabd8dd07c66b646460a9))

## [6.7.1](https://github.com/appium/appium-uiautomator2-driver/compare/v6.7.0...v6.7.1) (2025-12-12)

### Miscellaneous Chores

* **deps:** remove `source-map-support` ([#962](https://github.com/appium/appium-uiautomator2-driver/issues/962)) ([2bd655d](https://github.com/appium/appium-uiautomator2-driver/commit/2bd655d577a41885f3b910d6405d6826c16b7b67))

## [6.7.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.6.3...v6.7.0) (2025-12-09)

### Features

* add appium:adbListenAllNetwork with uiautomator2:adb_listen_all_network flag to add -a option for adb ([#955](https://github.com/appium/appium-uiautomator2-driver/issues/955)) ([5b0fa8b](https://github.com/appium/appium-uiautomator2-driver/commit/5b0fa8b61b41b9273f272c9a426b048463b51ddc))

## [6.6.3](https://github.com/appium/appium-uiautomator2-driver/compare/v6.6.2...v6.6.3) (2025-12-08)

### Miscellaneous Chores

* Ditch usage of @appium/test-support ([#954](https://github.com/appium/appium-uiautomator2-driver/issues/954)) ([9351cfc](https://github.com/appium/appium-uiautomator2-driver/commit/9351cfc9ef911155634abc06d28b497e182657c2))

## [6.6.2](https://github.com/appium/appium-uiautomator2-driver/compare/v6.6.1...v6.6.2) (2025-12-03)

### Bug Fixes

* Update mobile: screenshots endpoint to properly handle virtual display ids ([#951](https://github.com/appium/appium-uiautomator2-driver/issues/951)) ([5e96d51](https://github.com/appium/appium-uiautomator2-driver/commit/5e96d518372c332b108d28f96a0303ac6f97a1e9))

## [6.6.1](https://github.com/appium/appium-uiautomator2-driver/compare/v6.6.0...v6.6.1) (2025-12-02)

### Miscellaneous Chores

* Document new properties on list.. methods ([#950](https://github.com/appium/appium-uiautomator2-driver/issues/950)) ([1c74692](https://github.com/appium/appium-uiautomator2-driver/commit/1c7469240bd1be919bf017ea682806288eb7b526))

## [6.6.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.5.0...v6.6.0) (2025-12-01)

### Features

* Add documentation for 'mobile: listDisplays' API ([#948](https://github.com/appium/appium-uiautomator2-driver/issues/948)) ([df7ca78](https://github.com/appium/appium-uiautomator2-driver/commit/df7ca7816da2f4dd71482cfaabd9d51ba86a2206))

## [6.5.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.4.1...v6.5.0) (2025-12-01)

### Features

* Add 'mobile: listWindows' execute method ([#945](https://github.com/appium/appium-uiautomator2-driver/issues/945)) ([78ef335](https://github.com/appium/appium-uiautomator2-driver/commit/78ef335b7c3f7193f3e93f99250041f3747ccb13))

## [6.4.1](https://github.com/appium/appium-uiautomator2-driver/compare/v6.4.0...v6.4.1) (2025-11-30)

### Bug Fixes

* Add missing /appium prefix to the custom endpoint ([#944](https://github.com/appium/appium-uiautomator2-driver/issues/944)) ([deed050](https://github.com/appium/appium-uiautomator2-driver/commit/deed050054bc93e98cc24dc28710902589475c29))

## [6.4.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.3.0...v6.4.0) (2025-11-30)

### Features

* Add 'mobile: resetAccessibilityCache' API ([#943](https://github.com/appium/appium-uiautomator2-driver/issues/943)) ([97fceda](https://github.com/appium/appium-uiautomator2-driver/commit/97fceda17ee59fd45df7fe1c285d3e60399bebd3))

## [6.3.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.2.1...v6.3.0) (2025-11-21)

### Features

* add context for BiDi - log.entryAdded event ([#941](https://github.com/appium/appium-uiautomator2-driver/issues/941)) ([ec14146](https://github.com/appium/appium-uiautomator2-driver/commit/ec14146cd288d4eaf4ad259aed5019532531ff51))

## [6.2.1](https://github.com/appium/appium-uiautomator2-driver/compare/v6.2.0...v6.2.1) (2025-11-17)

### Miscellaneous Chores

* Bump android driver ([18df1b5](https://github.com/appium/appium-uiautomator2-driver/commit/18df1b512455a5b9207fb603f2db7551e7560a5e))

## [6.2.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.1.2...v6.2.0) (2025-11-16)

### Features

* Document 'mobile: getChromeCapabilities' extension ([#938](https://github.com/appium/appium-uiautomator2-driver/issues/938)) ([2adb038](https://github.com/appium/appium-uiautomator2-driver/commit/2adb03869d3e5d97e065446b75bfe0c7b641ba67))

## [6.1.2](https://github.com/appium/appium-uiautomator2-driver/compare/v6.1.1...v6.1.2) (2025-11-15)

### Miscellaneous Chores

* publish via trusted publisher ([#937](https://github.com/appium/appium-uiautomator2-driver/issues/937)) ([a04f3d4](https://github.com/appium/appium-uiautomator2-driver/commit/a04f3d4d902ffb67d3156d3f71d9d72e6e4286d7))

## [6.1.1](https://github.com/appium/appium-uiautomator2-driver/compare/v6.1.0...v6.1.1) (2025-11-09)

### Miscellaneous Chores

* Migrate UiAutomator2Server class to typescript ([#936](https://github.com/appium/appium-uiautomator2-driver/issues/936)) ([ed22e9a](https://github.com/appium/appium-uiautomator2-driver/commit/ed22e9aff54f991b2a81b6c4aab7baba878ef638))

## [6.1.0](https://github.com/appium/appium-uiautomator2-driver/compare/v6.0.2...v6.1.0) (2025-10-30)

### Features

* Document the chromedriverForwardBiDi capability ([#934](https://github.com/appium/appium-uiautomator2-driver/issues/934)) ([83db68c](https://github.com/appium/appium-uiautomator2-driver/commit/83db68c1916b75e707591b15654da507fe6e0a03))

## [6.0.2](https://github.com/appium/appium-uiautomator2-driver/compare/v6.0.1...v6.0.2) (2025-10-28)

### Miscellaneous Chores

* bump io.appium.settings to 7.0.1 basis ([#932](https://github.com/appium/appium-uiautomator2-driver/issues/932)) ([9a11765](https://github.com/appium/appium-uiautomator2-driver/commit/9a11765f89c9897cd6ae119623c61582770d3ea6))

## [6.0.1](https://github.com/appium/appium-uiautomator2-driver/compare/v6.0.0...v6.0.1) (2025-10-28)

### Miscellaneous Chores

* **deps:** bump io.appium.settings from 6.0.8 to 7.0.0 and appium-android-driver to 12 ([#931](https://github.com/appium/appium-uiautomator2-driver/issues/931)) ([01a7b6a](https://github.com/appium/appium-uiautomator2-driver/commit/01a7b6a5cae92f9a72f5c79ae1adba2aee528cb2))

## [6.0.0](https://github.com/appium/appium-uiautomator2-driver/compare/v5.0.7...v6.0.0) (2025-10-24)

### ⚠ BREAKING CHANGES

* Dropped support of older Android API levels below 26 (Oreo)

### Features

* Bump server version ([#929](https://github.com/appium/appium-uiautomator2-driver/issues/929)) ([d459273](https://github.com/appium/appium-uiautomator2-driver/commit/d459273422c336ad933f26699fac679f488d24e8))

## [5.0.7](https://github.com/appium/appium-uiautomator2-driver/compare/v5.0.6...v5.0.7) (2025-10-24)

### Miscellaneous Chores

* Bump various dependencies ([#928](https://github.com/appium/appium-uiautomator2-driver/issues/928)) ([435c838](https://github.com/appium/appium-uiautomator2-driver/commit/435c838e7b2b58819b46054ca67054f06a0cf44f))

## [5.0.6](https://github.com/appium/appium-uiautomator2-driver/compare/v5.0.5...v5.0.6) (2025-10-22)

### Miscellaneous Chores

* Bump android driver ([7730ccb](https://github.com/appium/appium-uiautomator2-driver/commit/7730ccb9970260bc217b8d1f10e1ee9e818e6941))

## [5.0.5](https://github.com/appium/appium-uiautomator2-driver/compare/v5.0.4...v5.0.5) (2025-10-08)

### Miscellaneous Chores

* Bump android driver ([885b8b6](https://github.com/appium/appium-uiautomator2-driver/commit/885b8b6191863a4536a511efc662a36486614a76))

## [5.0.4](https://github.com/appium/appium-uiautomator2-driver/compare/v5.0.3...v5.0.4) (2025-10-03)

### Miscellaneous Chores

* Bump dependencies ([5444a24](https://github.com/appium/appium-uiautomator2-driver/commit/5444a2421c1f462d6ce03fb1738432250fb0d2d0))

## [5.0.3](https://github.com/appium/appium-uiautomator2-driver/compare/v5.0.2...v5.0.3) (2025-09-17)

### Miscellaneous Chores

* Bump server version ([db099b5](https://github.com/appium/appium-uiautomator2-driver/commit/db099b5767c1b4340642c7ca6e90293006d39df7))

## [5.0.2](https://github.com/appium/appium-uiautomator2-driver/compare/v5.0.1...v5.0.2) (2025-09-16)

### Miscellaneous Chores

* bump appium-android-driver to 11.0.4 ([#921](https://github.com/appium/appium-uiautomator2-driver/issues/921)) ([0079706](https://github.com/appium/appium-uiautomator2-driver/commit/007970682b7db125397c7369e6203a4048180d8c))

## [5.0.1](https://github.com/appium/appium-uiautomator2-driver/compare/v5.0.0...v5.0.1) (2025-09-11)

### Bug Fixes

* Build ([3168daa](https://github.com/appium/appium-uiautomator2-driver/commit/3168daacbd94078e608a3eeafb4b864748a308fa))
* Missing await ([9d81a48](https://github.com/appium/appium-uiautomator2-driver/commit/9d81a4874ad19de85abdcc67cc6556d672442d7a))

### Miscellaneous Chores

* Update android driver ([b4d5f19](https://github.com/appium/appium-uiautomator2-driver/commit/b4d5f19560c3d51d7215f96f6d0b8863c1d82e93))

## [5.0.0](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.9...v5.0.0) (2025-08-19)

### ⚠ BREAKING CHANGES

* Required Node.js version has been bumped to ^20.19.0 || ^22.12.0 || >=24.0.0
* Required npm version has been bumped to >=10
* Required Appium server version has been bumped to >=3.0.0-rc.2

### Features

* Update server compatibility for appium 3 ([#915](https://github.com/appium/appium-uiautomator2-driver/issues/915)) ([fab8535](https://github.com/appium/appium-uiautomator2-driver/commit/fab8535bde0b1904cfa44afbe08e2d9a61560f55))

## [4.2.9](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.8...v4.2.9) (2025-08-17)

### Miscellaneous Chores

* remove no reference dev deps rimraf ([#914](https://github.com/appium/appium-uiautomator2-driver/issues/914)) ([f19349f](https://github.com/appium/appium-uiautomator2-driver/commit/f19349fb5a7ee9b1e131a5aa52a40e5ab9ded190))

## [4.2.8](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.7...v4.2.8) (2025-08-06)

### Miscellaneous Chores

* bump appium-android-driver to 10.3.11 ([#913](https://github.com/appium/appium-uiautomator2-driver/issues/913)) ([88d6cab](https://github.com/appium/appium-uiautomator2-driver/commit/88d6cab34eb1927787236b8e6d3b8114d6412a0d))

## [4.2.7](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.6...v4.2.7) (2025-07-23)

### Miscellaneous Chores

* docs for tooltip-text and text-has-clickable-span fields ([#912](https://github.com/appium/appium-uiautomator2-driver/issues/912)) ([fa77432](https://github.com/appium/appium-uiautomator2-driver/commit/fa7743205cb22f7144a12fd0ce5f76064819aa7d))

## [4.2.6](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.5...v4.2.6) (2025-07-20)

### Bug Fixes

* do not proxy commands for retrieving session data ([#911](https://github.com/appium/appium-uiautomator2-driver/issues/911)) ([3f86b10](https://github.com/appium/appium-uiautomator2-driver/commit/3f86b103a60fc3ff471bdd7e0f5c94711891aa21))

## [4.2.5](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.4...v4.2.5) (2025-07-06)

### Miscellaneous Chores

* Bump android driver ([01fe469](https://github.com/appium/appium-uiautomator2-driver/commit/01fe46943b875f7b00737bde911932e9bb876118))

## [4.2.4](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.3...v4.2.4) (2025-06-24)

### Miscellaneous Chores

* Bump android driver ([64c28f2](https://github.com/appium/appium-uiautomator2-driver/commit/64c28f24495028b975e9b33e719c38d6642ff6c8))

## [4.2.3](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.2...v4.2.3) (2025-04-25)

### Miscellaneous Chores

* add deprecated: true for get clipboard ([#887](https://github.com/appium/appium-uiautomator2-driver/issues/887)) ([19c6417](https://github.com/appium/appium-uiautomator2-driver/commit/19c6417ccfc336899d09d6bdf9b4532ad625babe))

## [4.2.2](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.1...v4.2.2) (2025-04-23)

### Miscellaneous Chores

* Bump android driver ([d52988e](https://github.com/appium/appium-uiautomator2-driver/commit/d52988ee20cba853d83218fee8cedbdc33c8a91c))

## [4.2.1](https://github.com/appium/appium-uiautomator2-driver/compare/v4.2.0...v4.2.1) (2025-04-16)

### Bug Fixes

* Update deprecated constant usage ([#885](https://github.com/appium/appium-uiautomator2-driver/issues/885)) ([9719cb5](https://github.com/appium/appium-uiautomator2-driver/commit/9719cb5bcffb55f0fd805eadfabf8804dad5c533))

## [4.2.0](https://github.com/appium/appium-uiautomator2-driver/compare/v4.1.5...v4.2.0) (2025-04-08)

### Features

* document the new currentDisplayId setting ([#882](https://github.com/appium/appium-uiautomator2-driver/issues/882)) ([cbb8d93](https://github.com/appium/appium-uiautomator2-driver/commit/cbb8d9305aba36bb5decc03445d596cfb095d6fa))

## [4.1.5](https://github.com/appium/appium-uiautomator2-driver/compare/v4.1.4...v4.1.5) (2025-03-21)

### Miscellaneous Chores

* Bump server version ([#874](https://github.com/appium/appium-uiautomator2-driver/issues/874)) ([b3b0898](https://github.com/appium/appium-uiautomator2-driver/commit/b3b089896e664efa50b0388e44ce1aa0e6af16bd))

## [4.1.4](https://github.com/appium/appium-uiautomator2-driver/compare/v4.1.3...v4.1.4) (2025-03-20)

### Bug Fixes

* Explicitly wait for the server shutdown before killing it forcefully ([#873](https://github.com/appium/appium-uiautomator2-driver/issues/873)) ([d3f50ef](https://github.com/appium/appium-uiautomator2-driver/commit/d3f50efc8d5b73451a1d105b5b684b67d7857326))

## [4.1.3](https://github.com/appium/appium-uiautomator2-driver/compare/v4.1.2...v4.1.3) (2025-03-17)

### Miscellaneous Chores

* remove duplicated mobile: backgroundApp definition from uia2 ([#871](https://github.com/appium/appium-uiautomator2-driver/issues/871)) ([1602c51](https://github.com/appium/appium-uiautomator2-driver/commit/1602c51d94084556fb3b1f2c2bba9e2605d7927a))

## [4.1.2](https://github.com/appium/appium-uiautomator2-driver/compare/v4.1.1...v4.1.2) (2025-03-14)

### Bug Fixes

* the return value of getConnectivity to follow the description ([e36a3cd](https://github.com/appium/appium-uiautomator2-driver/commit/e36a3cd2368459be44a0be76553b0024ba0ce060))

## [4.1.1](https://github.com/appium/appium-uiautomator2-driver/compare/v4.1.0...v4.1.1) (2025-03-10)

### Miscellaneous Chores

* bump io.appium.settings ([#870](https://github.com/appium/appium-uiautomator2-driver/issues/870)) ([3a999e7](https://github.com/appium/appium-uiautomator2-driver/commit/3a999e79ec610f1f3a28bcdb8bebb42ace093ce1))

## [4.1.0](https://github.com/appium/appium-uiautomator2-driver/compare/v4.0.3...v4.1.0) (2025-02-26)

### Features

* add more params in mobile: setGeolocation ([#867](https://github.com/appium/appium-uiautomator2-driver/issues/867)) ([8ead690](https://github.com/appium/appium-uiautomator2-driver/commit/8ead690dc9e8da1571604c4aba146644d6a1c2ab))

## [4.0.3](https://github.com/appium/appium-uiautomator2-driver/compare/v4.0.2...v4.0.3) (2025-02-22)

### Miscellaneous Chores

* Bumo android driver ([b28baaa](https://github.com/appium/appium-uiautomator2-driver/commit/b28baaa668b27d0496dad26cb69991be3b632e3f))

## [4.0.2](https://github.com/appium/appium-uiautomator2-driver/compare/v4.0.1...v4.0.2) (2025-02-21)

### Bug Fixes

* Add base path to proxy options ([#865](https://github.com/appium/appium-uiautomator2-driver/issues/865)) ([30a6ac3](https://github.com/appium/appium-uiautomator2-driver/commit/30a6ac3656b3ae28a07f4e6465fd630de88c16ca))

## [4.0.1](https://github.com/appium/appium-uiautomator2-driver/compare/v4.0.0...v4.0.1) (2025-02-10)

### Miscellaneous Chores

* docs for the new fields from AccessibilityNodeInfo ([#862](https://github.com/appium/appium-uiautomator2-driver/issues/862)) ([815c247](https://github.com/appium/appium-uiautomator2-driver/commit/815c247000e03cceac683e7a4122156e3ea5e2ea))

## [4.0.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.10.0...v4.0.0) (2025-02-01)

### ⚠ BREAKING CHANGES

* The following methods and properties were **removed**:
- mobileSetClipboard -> replaced by setClipboard
- mobileGetClipboard -> replaced by getClipboard
- executeMobile -> replaced by execute (the` script` argument must also be changed to start with `mobile: `)
- mobileCommandsMapping -> replaced by executeMethodsMap
- mobileGetAppStrings -> replaced by getStrings
* The following methods were **changed**:
- mobileDragGesture
- mobileFlingGesture
- mobileDoubleClickGesture
- mobileClickGesture
- mobilePinchOpenGesture
- mobilePinchCloseGesture
- mobileSwipeGesture
- mobileScrollGesture
- mobileScrollBackTo
- mobileScroll
- mobileDeepLink
- mobileAcceptAlert
- mobileDismissAlert
- mobileType
- mobileReplaceElementValue
- mobileInstallMultipleApks
- mobileBackgroundApp
- mobilePressKey
- mobileScreenshots
- mobileScheduleAction
- mobileUnscheduleAction
- mobileGetActionHistory
* The following obsolete type definitions were **removed**:
- DragOptions
- FlingOptions
- ClickOptions
- LongClickOptions
- PinchOptions
- SwipeOptions
- ScrollGestureOptions
- ScrollElementToElementOpts
- ScrollOptions
- DeepLinkOpts
- AcceptAlertOptions
- DismissAlertOptions
- TypingOptions
- ReplaceValueOptions
- InstallMultipleApksOptions
- BackgroundAppOptions
- PressKeyOptions
- ScreenshotsOpts
- ActionArgs
- SetClipboardOpts
- GetAppStringsOptions


Based on https://github.com/appium/appium-android-driver/pull/982

### Features

* Add support of executeMethodMap ([#863](https://github.com/appium/appium-uiautomator2-driver/issues/863)) ([4c45c3a](https://github.com/appium/appium-uiautomator2-driver/commit/4c45c3a85a574cb4d207ab827ce98421812d99f2))

## [3.10.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.9...v3.10.0) (2025-01-24)

### Features

* bump appium-adb to handle screenState=SCREEN_STATE_OFF as locked ([#861](https://github.com/appium/appium-uiautomator2-driver/issues/861)) ([fdd362a](https://github.com/appium/appium-uiautomator2-driver/commit/fdd362a8087c66aa6a0825bb18865a43e2ee5288))

## [3.9.9](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.8...v3.9.9) (2025-01-16)

### Miscellaneous Chores

* bump io.appium.settings to include the broad cast receiver update ([#858](https://github.com/appium/appium-uiautomator2-driver/issues/858)) ([bd8cfe7](https://github.com/appium/appium-uiautomator2-driver/commit/bd8cfe77da8ab3f47a80af7550c0f8ebb9abb695))

## [3.9.8](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.7...v3.9.8) (2025-01-09)

### Miscellaneous Chores

* Add closing log quote ([2398564](https://github.com/appium/appium-uiautomator2-driver/commit/2398564421a8a05490cf077b8f32b8f6ddfb5f32))
* Bump adb ([#857](https://github.com/appium/appium-uiautomator2-driver/issues/857)) ([b443c0a](https://github.com/appium/appium-uiautomator2-driver/commit/b443c0ac13930ea9a0f9008a07538632bbb6e81f))

## [3.9.7](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.6...v3.9.7) (2025-01-05)

### Miscellaneous Chores

* Bump android driver ([f5a326e](https://github.com/appium/appium-uiautomator2-driver/commit/f5a326e385e782f1298d03901b8d4f3168ff0b90))

## [3.9.6](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.5...v3.9.6) (2024-12-27)

### Bug Fixes

* Tune retrieval of package launch info ([#853](https://github.com/appium/appium-uiautomator2-driver/issues/853)) ([90a68b1](https://github.com/appium/appium-uiautomator2-driver/commit/90a68b1d9cba41c28b198a4ee9aa4fa55379acb3))

## [3.9.5](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.4...v3.9.5) (2024-12-14)

### Miscellaneous Chores

* Tune contextUpdated event generation ([#850](https://github.com/appium/appium-uiautomator2-driver/issues/850)) ([324d094](https://github.com/appium/appium-uiautomator2-driver/commit/324d0940767e201e4675f31c2fbca0d34ed7da22))

## [3.9.4](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.3...v3.9.4) (2024-12-13)

### Miscellaneous Chores

* Replace occurrences of the deprecated errorAndThrow API ([#849](https://github.com/appium/appium-uiautomator2-driver/issues/849)) ([c562ca5](https://github.com/appium/appium-uiautomator2-driver/commit/c562ca58897e4df84e78a199b40a552b5659e026))

## [3.9.3](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.2...v3.9.3) (2024-12-11)

### Bug Fixes

* Make package parameter of deep link command optional ([#847](https://github.com/appium/appium-uiautomator2-driver/issues/847)) ([ddc7477](https://github.com/appium/appium-uiautomator2-driver/commit/ddc7477b6c62b93469364ed433b88cbdbb91e4b7))

## [3.9.2](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.1...v3.9.2) (2024-12-09)

### Miscellaneous Chores

* allow compatibility with appium 3 beta ([471e156](https://github.com/appium/appium-uiautomator2-driver/commit/471e156b9b537465b6a0d49cd92c0431be57fd64))

## [3.9.1](https://github.com/appium/appium-uiautomator2-driver/compare/v3.9.0...v3.9.1) (2024-11-27)

### Miscellaneous Chores

* Bump android driver ([1bea8e7](https://github.com/appium/appium-uiautomator2-driver/commit/1bea8e761d941fd2e7c4d4cc1a84570d1786f327))

## [3.9.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.8.3...v3.9.0) (2024-11-18)

### Features

* Add a BiDi event upon context change ([#838](https://github.com/appium/appium-uiautomator2-driver/issues/838)) ([fabbc8d](https://github.com/appium/appium-uiautomator2-driver/commit/fabbc8dad628fe0c9d776a542180711d836ff3be))

## [3.8.3](https://github.com/appium/appium-uiautomator2-driver/compare/v3.8.2...v3.8.3) (2024-11-14)

### Miscellaneous Chores

* Bump android driver ([728270f](https://github.com/appium/appium-uiautomator2-driver/commit/728270f90f6f82e37edb831a4b7e3832a5ea43eb))

## [3.8.2](https://github.com/appium/appium-uiautomator2-driver/compare/v3.8.1...v3.8.2) (2024-11-11)

### Miscellaneous Chores

* bump adb to include supporting activities with unicode chars ([#836](https://github.com/appium/appium-uiautomator2-driver/issues/836)) ([c36962e](https://github.com/appium/appium-uiautomator2-driver/commit/c36962ebc135a1d8f761aa4e1a9bada3488408c0))

## [3.8.1](https://github.com/appium/appium-uiautomator2-driver/compare/v3.8.0...v3.8.1) (2024-10-31)

### Miscellaneous Chores

* Bump android driver ([aeb5809](https://github.com/appium/appium-uiautomator2-driver/commit/aeb58092119ac58a7ff1c761332dd75f028f3e0a))

## [3.8.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.11...v3.8.0) (2024-09-17)

### Features

* Bump appium-chromedriver ([#828](https://github.com/appium/appium-uiautomator2-driver/issues/828)) ([653b140](https://github.com/appium/appium-uiautomator2-driver/commit/653b140b639c03ea8573efc2d3fe0662f60df681))

## [3.7.11](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.10...v3.7.11) (2024-09-13)

### Miscellaneous Chores

* Bump android driver ([c62ae8c](https://github.com/appium/appium-uiautomator2-driver/commit/c62ae8c632fb343e0d724a444994625c6b9a2f94))

## [3.7.10](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.9...v3.7.10) (2024-09-12)

### Miscellaneous Chores

* Bump android driver ([2b9ed23](https://github.com/appium/appium-uiautomator2-driver/commit/2b9ed23bec173c9c8b7683c5de42c04c7256a6f8))

## [3.7.9](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.8...v3.7.9) (2024-09-03)

### Miscellaneous Chores

* Bump server version ([716d364](https://github.com/appium/appium-uiautomator2-driver/commit/716d36404915c8b867b1b90fc9f986f681162357))

## [3.7.8](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.7...v3.7.8) (2024-08-29)

### Miscellaneous Chores

* bump android driver ([3b6b270](https://github.com/appium/appium-uiautomator2-driver/commit/3b6b270150221f84498824bd31904c91c2fafb20))

## [3.7.7](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.6...v3.7.7) (2024-08-14)

### Bug Fixes

* apply the latest io.appium.settings ([a1dfde4](https://github.com/appium/appium-uiautomator2-driver/commit/a1dfde4b3d9ffcfcdd89caa0e9382231970359bb))

## [3.7.6](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.5...v3.7.6) (2024-08-06)

### Miscellaneous Chores

* Bump adb ([36b265e](https://github.com/appium/appium-uiautomator2-driver/commit/36b265e9a39cf089936a145e7fc251a23423fbdb))

## [3.7.5](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.4...v3.7.5) (2024-08-02)

### Miscellaneous Chores

* Replace fancy-log dependency with appium logger ([#809](https://github.com/appium/appium-uiautomator2-driver/issues/809)) ([8ec7aa7](https://github.com/appium/appium-uiautomator2-driver/commit/8ec7aa7eff586a0b3ee898bb20dbded8ed44bc34))

## [3.7.4](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.3...v3.7.4) (2024-07-23)

### Bug Fixes

* stop uia2 process as well in cleanupAutomationLeftovers ([#807](https://github.com/appium/appium-uiautomator2-driver/issues/807)) ([69abc42](https://github.com/appium/appium-uiautomator2-driver/commit/69abc425ff36359ac7b58bead82ece0e0fdd1ab3))

## [3.7.3](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.2...v3.7.3) (2024-07-15)

### Miscellaneous Chores

* Bump android driver ([#806](https://github.com/appium/appium-uiautomator2-driver/issues/806)) ([b109867](https://github.com/appium/appium-uiautomator2-driver/commit/b109867e7e2a06fc301c9e82596d698979a338ee))

## [3.7.2](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.1...v3.7.2) (2024-07-09)

### Miscellaneous Chores

* Remove extra import ([9f2d42d](https://github.com/appium/appium-uiautomator2-driver/commit/9f2d42da50a444cd77d4432151656b2252e2c941))

## [3.7.1](https://github.com/appium/appium-uiautomator2-driver/compare/v3.7.0...v3.7.1) (2024-07-03)

### Bug Fixes

* Update instrumentation process handling logic ([#801](https://github.com/appium/appium-uiautomator2-driver/issues/801)) ([75da896](https://github.com/appium/appium-uiautomator2-driver/commit/75da896701399420b4880a71d0d28db59fa5d322))

## [3.7.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.6.1...v3.7.0) (2024-06-27)

### Features

* Add mobile: wrappers for clipboard APIs ([#800](https://github.com/appium/appium-uiautomator2-driver/issues/800)) ([7789b1d](https://github.com/appium/appium-uiautomator2-driver/commit/7789b1d4636c4ade8a6f28e759acccdfb25b53f8))

## [3.6.1](https://github.com/appium/appium-uiautomator2-driver/compare/v3.6.0...v3.6.1) (2024-06-23)

### Miscellaneous Chores

* Bump chai and chai-as-promised ([#799](https://github.com/appium/appium-uiautomator2-driver/issues/799)) ([35734db](https://github.com/appium/appium-uiautomator2-driver/commit/35734db0225b5d4af3d2aa72c2160149c94b954b))

## [3.6.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.5.7...v3.6.0) (2024-06-22)

### Features

* Document injectedImageProperties capability ([#798](https://github.com/appium/appium-uiautomator2-driver/issues/798)) ([48e3255](https://github.com/appium/appium-uiautomator2-driver/commit/48e3255eff9c3c0a6cd075f2a279ed1937664844))

## [3.5.7](https://github.com/appium/appium-uiautomator2-driver/compare/v3.5.6...v3.5.7) (2024-06-22)

### Bug Fixes

* uninstall installed uia2 servers if they were greater than on-going session ([#796](https://github.com/appium/appium-uiautomator2-driver/issues/796)) ([62b9056](https://github.com/appium/appium-uiautomator2-driver/commit/62b9056f4002d42d16a469709e03f43af6aec5a5))

## [3.5.6](https://github.com/appium/appium-uiautomator2-driver/compare/v3.5.5...v3.5.6) (2024-06-18)

### Miscellaneous Chores

* Bump server version ([91c7707](https://github.com/appium/appium-uiautomator2-driver/commit/91c770761cc5e33f153be8ec18591bc1cd07135f))

## [3.5.5](https://github.com/appium/appium-uiautomator2-driver/compare/v3.5.4...v3.5.5) (2024-06-16)

### Miscellaneous Chores

* bump server version ([8e6ec16](https://github.com/appium/appium-uiautomator2-driver/commit/8e6ec166ce99d65bee84182c5fee1a326460d71f))

## [3.5.4](https://github.com/appium/appium-uiautomator2-driver/compare/v3.5.3...v3.5.4) (2024-06-14)

### Bug Fixes

* Add a workaround for wrong adb exit code on service stop ([#794](https://github.com/appium/appium-uiautomator2-driver/issues/794)) ([31e79ab](https://github.com/appium/appium-uiautomator2-driver/commit/31e79ab059700c2b09297a705ac3b03268ec6b84))

## [3.5.3](https://github.com/appium/appium-uiautomator2-driver/compare/v3.5.2...v3.5.3) (2024-06-10)

### Miscellaneous Chores

* use latest io.appium.settings ([#789](https://github.com/appium/appium-uiautomator2-driver/issues/789)) ([13104ba](https://github.com/appium/appium-uiautomator2-driver/commit/13104ba69d55def1540c782425e62bac9050f8fa))

## [3.5.2](https://github.com/appium/appium-uiautomator2-driver/compare/v3.5.1...v3.5.2) (2024-05-21)


### Bug Fixes

* bring mobile: backgroundApp back ([#783](https://github.com/appium/appium-uiautomator2-driver/issues/783)) ([fcd7033](https://github.com/appium/appium-uiautomator2-driver/commit/fcd70333c5a94c3210f38d01039d2577d24f7b99))

## [3.5.1](https://github.com/appium/appium-uiautomator2-driver/compare/v3.5.0...v3.5.1) (2024-05-16)


### Miscellaneous Chores

* Update dev dependencies ([4224eaa](https://github.com/appium/appium-uiautomator2-driver/commit/4224eaab352a43bef0bbc5e50942c3d1af340cd7))

## [3.5.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.4.0...v3.5.0) (2024-05-12)


### Features

* Align the implementation of execute method map with other android drivers ([#780](https://github.com/appium/appium-uiautomator2-driver/issues/780)) ([d376a9b](https://github.com/appium/appium-uiautomator2-driver/commit/d376a9b344c2138fe89403640733dd489e965606))

## [3.4.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.3.0...v3.4.0) (2024-05-11)


### Features

* Add helpers to control bluetooth and nfc adapters ([#779](https://github.com/appium/appium-uiautomator2-driver/issues/779)) ([a9403ff](https://github.com/appium/appium-uiautomator2-driver/commit/a9403ffcd58560be6af0f8c80b302cf750789a98))

## [3.3.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.2.0...v3.3.0) (2024-05-09)


### Features

* add user option for mobile: isAppInstalled ([#778](https://github.com/appium/appium-uiautomator2-driver/issues/778)) ([2a0e9a5](https://github.com/appium/appium-uiautomator2-driver/commit/2a0e9a5d98a0f14bb69914136df24ff2c7633c02))

## [3.2.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.1.0...v3.2.0) (2024-05-03)


### Features

* Add `mobile: injectEmulatorCameraImage` extension ([#772](https://github.com/appium/appium-uiautomator2-driver/issues/772)) ([768a629](https://github.com/appium/appium-uiautomator2-driver/commit/768a629b1d24e7c96ffc28c9068f4bfe5a2393b4))

## [3.1.0](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.8...v3.1.0) (2024-04-10)


### Features

* Add the support of `timeZone` capability ([#761](https://github.com/appium/appium-uiautomator2-driver/issues/761)) ([f2039d3](https://github.com/appium/appium-uiautomator2-driver/commit/f2039d30c0df22f4720b285c9ca262e2d3f9d24f))

## [3.0.8](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.7...v3.0.8) (2024-04-09)


### Miscellaneous Chores

* Remove extra imports ([11aea03](https://github.com/appium/appium-uiautomator2-driver/commit/11aea03218fcb2e59e07bfcff25ddca86846a36f))

## [3.0.7](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.6...v3.0.7) (2024-04-09)


### Miscellaneous Chores

* Skip signature checks of server packages ([#759](https://github.com/appium/appium-uiautomator2-driver/issues/759)) ([6e43272](https://github.com/appium/appium-uiautomator2-driver/commit/6e4327213d8519f6a0768c2b0516ea01638a70b3))

## [3.0.6](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.5...v3.0.6) (2024-04-08)


### Miscellaneous Chores

* Bump android driver ([1cf44c6](https://github.com/appium/appium-uiautomator2-driver/commit/1cf44c6840f82de9ba59ee5c333b55fb24be70a2))

## [3.0.5](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.4...v3.0.5) (2024-04-01)


### Miscellaneous Chores

* bump appium-android-driver ([2683085](https://github.com/appium/appium-uiautomator2-driver/commit/2683085a2f412673b6ef6721e9b1632d2e5c505c))

## [3.0.4](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.3...v3.0.4) (2024-03-20)


### Bug Fixes

* Skip chromedriver proxy suspend if the proxy is not initialized yet ([#754](https://github.com/appium/appium-uiautomator2-driver/issues/754)) ([a6d9146](https://github.com/appium/appium-uiautomator2-driver/commit/a6d91468dc409bfdac017695ca4fb52a600d15a5))

## [3.0.3](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.2...v3.0.3) (2024-03-18)


### Miscellaneous Chores

* bump android driver ([decda6d](https://github.com/appium/appium-uiautomator2-driver/commit/decda6db2583dcf8d9c290df0f546278f4bca398))

## [3.0.2](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.1...v3.0.2) (2024-03-07)


### Miscellaneous Chores

* bump typescript ([b6f4cec](https://github.com/appium/appium-uiautomator2-driver/commit/b6f4cec5e95ef0d8196ad3134784c9e85cd0363c))

## [3.0.1](https://github.com/appium/appium-uiautomator2-driver/compare/v3.0.0...v3.0.1) (2024-02-23)


### Miscellaneous Chores

* bump uia2 server that has androidx.test.uiautomator:uiautomator:2.3.0 ([#744](https://github.com/appium/appium-uiautomator2-driver/issues/744)) ([56dab5d](https://github.com/appium/appium-uiautomator2-driver/commit/56dab5d4081bf9ca64b8736be636c5210965dc34))

## [3.0.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.45.1...v3.0.0) (2024-02-10)


### ⚠ BREAKING CHANGES

* Removed obsolete MJSONWP touch route handlers. Use W3C actions or gesture shortcuts instead:

- doSwipe
- doDrag
- touchDown
- touchLongClick
- touchMove
- touchUp
- tap
- doPerformMultiAction

### Features

* Removed obsolete MJSONWP touch actions ([#738](https://github.com/appium/appium-uiautomator2-driver/issues/738)) ([520fe26](https://github.com/appium/appium-uiautomator2-driver/commit/520fe262c70883ba18aa01b2a34873516fbc8557))

## [2.45.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.45.0...v2.45.1) (2024-02-10)


### Bug Fixes

* Argument type for performActions API ([#735](https://github.com/appium/appium-uiautomator2-driver/issues/735)) ([d0e7c2f](https://github.com/appium/appium-uiautomator2-driver/commit/d0e7c2f9859de4382cd35366915b1b4a3af34514))

## [2.45.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.44.3...v2.45.0) (2024-02-08)


### Features

* add checkVersion option for mobile:installApp ([#736](https://github.com/appium/appium-uiautomator2-driver/issues/736)) ([95d46f4](https://github.com/appium/appium-uiautomator2-driver/commit/95d46f47cb738a6087da2d5262c0c7b6af1fedd1))

## [2.44.3](https://github.com/appium/appium-uiautomator2-driver/compare/v2.44.2...v2.44.3) (2024-02-07)


### Bug Fixes

* Init adb as the first step upon session creation ([#733](https://github.com/appium/appium-uiautomator2-driver/issues/733)) ([fbe80e9](https://github.com/appium/appium-uiautomator2-driver/commit/fbe80e9df51b84da115184ebe1974760cdd47d67))

## [2.44.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.44.1...v2.44.2) (2024-02-06)


### Bug Fixes

* Detect the browser activity dynamically ([#730](https://github.com/appium/appium-uiautomator2-driver/issues/730)) ([9cc4116](https://github.com/appium/appium-uiautomator2-driver/commit/9cc4116759f0e8d4975c92a6667660bea38609d9))

## [2.44.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.44.0...v2.44.1) (2024-02-06)


### Bug Fixes

* fix mobile: screenshots for WDIO ([#731](https://github.com/appium/appium-uiautomator2-driver/issues/731)) ([ac28c0c](https://github.com/appium/appium-uiautomator2-driver/commit/ac28c0cde3716dd684e088b4d12ca823b4316aaf))

## [2.44.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.43.4...v2.44.0) (2024-02-02)


### Features

* Paralellize session setup steps ([#729](https://github.com/appium/appium-uiautomator2-driver/issues/729)) ([b11356f](https://github.com/appium/appium-uiautomator2-driver/commit/b11356fa075aa71003bc363df050286ee738f4b8))

## [2.43.4](https://github.com/appium/appium-uiautomator2-driver/compare/v2.43.3...v2.43.4) (2024-01-30)


### Miscellaneous Chores

* Bump server version ([f0b0b84](https://github.com/appium/appium-uiautomator2-driver/commit/f0b0b8448e97465921f16064fd14b7cbc9eb4fa6))

## [2.43.3](https://github.com/appium/appium-uiautomator2-driver/compare/v2.43.2...v2.43.3) (2024-01-29)


### Miscellaneous Chores

* Bump android driver ([ffd126d](https://github.com/appium/appium-uiautomator2-driver/commit/ffd126d5eef1d89622b93785348279042c4f832d))

## [2.43.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.43.1...v2.43.2) (2024-01-27)


### Miscellaneous Chores

* Remove husky and commitlint ([#726](https://github.com/appium/appium-uiautomator2-driver/issues/726)) ([e9147ee](https://github.com/appium/appium-uiautomator2-driver/commit/e9147ee98d8e751414cd8c3c3a9986256e66641a))

## [2.43.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.43.0...v2.43.1) (2024-01-26)


### Bug Fixes

* createADB ([#724](https://github.com/appium/appium-uiautomator2-driver/issues/724)) ([fef068a](https://github.com/appium/appium-uiautomator2-driver/commit/fef068a4c5d4513223c1f9e3a5f1ba53c32adec6))

## [2.43.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.42.2...v2.43.0) (2024-01-25)


### Features

* Update android-driver ([#720](https://github.com/appium/appium-uiautomator2-driver/issues/720)) ([f352359](https://github.com/appium/appium-uiautomator2-driver/commit/f35235970904fd89f736b4fdd9a8635858719edb))

## [2.42.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.42.1...v2.42.2) (2024-01-23)


### Bug Fixes

* bump appium android driver to 7.8.3 (for getContexts) ([#718](https://github.com/appium/appium-uiautomator2-driver/issues/718)) ([1bd9358](https://github.com/appium/appium-uiautomator2-driver/commit/1bd9358566a902dcd7062e0f0667a724cc1a1c26))

## [2.42.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.42.0...v2.42.1) (2024-01-14)


### Miscellaneous Chores

* Bump appium-adb ([#716](https://github.com/appium/appium-uiautomator2-driver/issues/716)) ([598f137](https://github.com/appium/appium-uiautomator2-driver/commit/598f137c7bcde8694a189f161397f6cb70c7277c))

## [2.42.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.41.0...v2.42.0) (2024-01-12)


### Features

* Use APIs imported from the io.appium.settings package ([#715](https://github.com/appium/appium-uiautomator2-driver/issues/715)) ([f55625a](https://github.com/appium/appium-uiautomator2-driver/commit/f55625a32afc174cec6d92178ef15bcc0bb0d79f))

## [2.41.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.40.2...v2.41.0) (2024-01-11)


### Features

* Document the helper method to simulate the low-memory event ([#714](https://github.com/appium/appium-uiautomator2-driver/issues/714)) ([d9c9863](https://github.com/appium/appium-uiautomator2-driver/commit/d9c98638296c4d770f9e50d86ec6775cd4b00c2a))

## [2.40.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.40.1...v2.40.2) (2024-01-10)


### Miscellaneous Chores

* Bump server version ([48b6914](https://github.com/appium/appium-uiautomator2-driver/commit/48b691423db1100787ee033a225a7f5211906f8a))

## [2.40.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.40.0...v2.40.1) (2024-01-10)


### Bug Fixes

* io.appium.settings process check as the foreground service check ([#713](https://github.com/appium/appium-uiautomator2-driver/issues/713)) ([4fcdd7b](https://github.com/appium/appium-uiautomator2-driver/commit/4fcdd7b4f96f8fae7f658340c5e228fb85c210cf))

## [2.40.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.39.0...v2.40.0) (2024-01-07)


### Features

* update io.appium.settings to use newer location deps ([#712](https://github.com/appium/appium-uiautomator2-driver/issues/712)) ([0d595aa](https://github.com/appium/appium-uiautomator2-driver/commit/0d595aac2bbadd3756a9ff58f7906ea57da078f1))

## [2.39.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.38.0...v2.39.0) (2024-01-05)


### Features

* Add doctor checks ([#711](https://github.com/appium/appium-uiautomator2-driver/issues/711)) ([0e6c8fe](https://github.com/appium/appium-uiautomator2-driver/commit/0e6c8fed60345125f8ca78d70bb8e934cd50a6bc))

## [2.38.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.37.1...v2.38.0) (2024-01-05)


### Features

* Bump the server version ([#710](https://github.com/appium/appium-uiautomator2-driver/issues/710)) ([4ee3b7e](https://github.com/appium/appium-uiautomator2-driver/commit/4ee3b7eeac77fa53d3e437bc311e31a1d057176e))

## [2.37.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.37.0...v2.37.1) (2024-01-03)


### Bug Fixes

* minor fixes for upcoming androidx.test.uiautomator:uiautomator:2.3.0 ([#708](https://github.com/appium/appium-uiautomator2-driver/issues/708)) ([166ab62](https://github.com/appium/appium-uiautomator2-driver/commit/166ab623e99b02e06b423d1737814896ee685cba))

## [2.37.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.36.0...v2.37.0) (2023-12-30)


### Features

* bump the server's targetSdkVersion from 32 to 33 ([#705](https://github.com/appium/appium-uiautomator2-driver/issues/705)) ([8fda76d](https://github.com/appium/appium-uiautomator2-driver/commit/8fda76d2900d63b51b08c0e3aa912bb11ee8992d))

## [2.36.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.35.0...v2.36.0) (2023-12-26)


### Features

* bump server's targetSdkVersion from 30 to 32 ([#702](https://github.com/appium/appium-uiautomator2-driver/issues/702)) ([e49b991](https://github.com/appium/appium-uiautomator2-driver/commit/e49b991a3be7872f61def86c8c3f1d4815678736))

## [2.35.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.34.2...v2.35.0) (2023-12-18)


### Features

* let mobile: getContexts gives waitForWebviewMs ([#699](https://github.com/appium/appium-uiautomator2-driver/issues/699)) ([c0f90cf](https://github.com/appium/appium-uiautomator2-driver/commit/c0f90cfd8c01d3852fbc3786c6458290441f18ae))

## [2.34.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.34.1...v2.34.2) (2023-12-02)


### Miscellaneous Chores

* update publish.js.yml ([#696](https://github.com/appium/appium-uiautomator2-driver/issues/696)) ([2af984f](https://github.com/appium/appium-uiautomator2-driver/commit/2af984f3d5d289c25d0b4a694f8a057db068c48a))

## [2.34.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.34.0...v2.34.1) (2023-11-08)


### Miscellaneous Chores

* use omit to prune dev and peer ([#693](https://github.com/appium/appium-uiautomator2-driver/issues/693)) ([712cfce](https://github.com/appium/appium-uiautomator2-driver/commit/712cfce64767ae0d0785da49248f9d35bcf15015))

## [2.34.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.33.1...v2.34.0) (2023-11-03)


### Features

* Add support of UiModeManager service commands ([#691](https://github.com/appium/appium-uiautomator2-driver/issues/691)) ([89303f0](https://github.com/appium/appium-uiautomator2-driver/commit/89303f0e77dc7bbc6c7a3e685efd3ecb63370c94))

## [2.33.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.33.0...v2.33.1) (2023-10-31)


### Bug Fixes

* Properly read systemPort value from capabilities ([#689](https://github.com/appium/appium-uiautomator2-driver/issues/689)) ([cfaccb5](https://github.com/appium/appium-uiautomator2-driver/commit/cfaccb528c8a42c4185ca88c2dafbcbbc4ee80c2))

## [2.33.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.32.3...v2.33.0) (2023-10-30)


### Features

* Add hideKeyboard capability ([#686](https://github.com/appium/appium-uiautomator2-driver/issues/686)) ([708f41c](https://github.com/appium/appium-uiautomator2-driver/commit/708f41c087f64f32a022dd34715dc68b4004a852))

## [2.32.3](https://github.com/appium/appium-uiautomator2-driver/compare/v2.32.2...v2.32.3) (2023-10-19)


### Miscellaneous Chores

* Always use latest types ([19754b2](https://github.com/appium/appium-uiautomator2-driver/commit/19754b2b0043b03df729e588a62eec0e571557b3))

## [2.32.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.32.1...v2.32.2) (2023-10-18)


### Miscellaneous Chores

* Remove the obsolete coverage-related stuff ([#677](https://github.com/appium/appium-uiautomator2-driver/issues/677)) ([977816e](https://github.com/appium/appium-uiautomator2-driver/commit/977816e6eaed4780a91225178d0d98aa8fa5c5b5))

## [2.32.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.32.0...v2.32.1) (2023-10-17)


### Miscellaneous Chores

* Remove obsolete driver options ([#676](https://github.com/appium/appium-uiautomator2-driver/issues/676)) ([2a296dc](https://github.com/appium/appium-uiautomator2-driver/commit/2a296dc7a82e686f7cf811db72fe02bd143fca7b))

## [2.32.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.31.4...v2.32.0) (2023-10-17)


### Features

* Add 'mobile: deviceidle' extension ([#673](https://github.com/appium/appium-uiautomator2-driver/issues/673)) ([5c59c10](https://github.com/appium/appium-uiautomator2-driver/commit/5c59c10488a216c3c526c9a1c3326a9aea6d31de))

## [2.31.4](https://github.com/appium/appium-uiautomator2-driver/compare/v2.31.3...v2.31.4) (2023-10-16)


### Miscellaneous Chores

* Normalize execute script names ([#672](https://github.com/appium/appium-uiautomator2-driver/issues/672)) ([ca1d6e9](https://github.com/appium/appium-uiautomator2-driver/commit/ca1d6e94c058cc9ae8511c7b45e4f0c577b83de8))

## [2.31.3](https://github.com/appium/appium-uiautomator2-driver/compare/v2.31.2...v2.31.3) (2023-10-15)


### Bug Fixes

* Make app not required ([#664](https://github.com/appium/appium-uiautomator2-driver/issues/664)) ([636391e](https://github.com/appium/appium-uiautomator2-driver/commit/636391e53313f6c612a87beacfb15d7fdd1fa439))

## [2.31.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.31.1...v2.31.2) (2023-10-15)


### Miscellaneous Chores

* bump css-selector-parser to v3 ([#663](https://github.com/appium/appium-uiautomator2-driver/issues/663)) ([179670e](https://github.com/appium/appium-uiautomator2-driver/commit/179670e152c6c01c88183f539902220b775ff0c4))

## [2.31.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.31.0...v2.31.1) (2023-10-14)


### Miscellaneous Chores

* add error log for this.adb.setHiddenApiPolicy error ([#656](https://github.com/appium/appium-uiautomator2-driver/issues/656)) ([5c076c5](https://github.com/appium/appium-uiautomator2-driver/commit/5c076c5c4ffb565a4d8f44f8f0595e2b19c2e99c))

## [2.31.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.30.0...v2.31.0) (2023-10-14)


### Features

* Bump android driver to v7 ([#662](https://github.com/appium/appium-uiautomator2-driver/issues/662)) ([a54bc4a](https://github.com/appium/appium-uiautomator2-driver/commit/a54bc4a2d45bed3ddd0f632048f928b76609e0b2))

## [2.30.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.11...v2.30.0) (2023-10-13)


### Features

* add all the types ([#635](https://github.com/appium/appium-uiautomator2-driver/issues/635)) ([623f49b](https://github.com/appium/appium-uiautomator2-driver/commit/623f49ba363bcfd930021fb5fa7cfe030b5683fb))

## [2.29.11](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.10...v2.29.11) (2023-10-08)


### Miscellaneous Chores

* Bump appium-adb ([92e9884](https://github.com/appium/appium-uiautomator2-driver/commit/92e98841a2bb5c6dfd7924d55a82bb65194c8b11))

## [2.29.10](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.9...v2.29.10) (2023-09-24)


### Bug Fixes

* release package ([#658](https://github.com/appium/appium-uiautomator2-driver/issues/658)) ([ef483e3](https://github.com/appium/appium-uiautomator2-driver/commit/ef483e34ec9a23c3b63ab76d849b25403435a58e))

## [2.29.9](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.8...v2.29.9) (2023-09-21)


### Bug Fixes

* check if the instrumentation process stops by sending a request ([#655](https://github.com/appium/appium-uiautomator2-driver/issues/655)) ([d42950a](https://github.com/appium/appium-uiautomator2-driver/commit/d42950acb44ad8458932f4617cf110825dab8737))

## [2.29.8](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.7...v2.29.8) (2023-09-14)


### Miscellaneous Chores

* Bump android driver ([a69ca17](https://github.com/appium/appium-uiautomator2-driver/commit/a69ca17842d315751af5cf25b1589148a3d41e2a))

## [2.29.7](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.6...v2.29.7) (2023-09-12)


### Miscellaneous Chores

* Bump modules ([fcb6a3a](https://github.com/appium/appium-uiautomator2-driver/commit/fcb6a3ac19cd8f685a82cb8288879d74368e7f5e))

## [2.29.6](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.5...v2.29.6) (2023-09-07)


### Bug Fixes

* Add missing command accessors ([#652](https://github.com/appium/appium-uiautomator2-driver/issues/652)) ([8e39019](https://github.com/appium/appium-uiautomator2-driver/commit/8e39019f869f9ec520ffe5cf886aa46fe2be487e))

## [2.29.5](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.4...v2.29.5) (2023-08-21)


### Bug Fixes

* upgrade appium-chromedriver to latest ([ecfecbf](https://github.com/appium/appium-uiautomator2-driver/commit/ecfecbf75dce2f037a4344bed065fb538be64cda))

## [2.29.4](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.3...v2.29.4) (2023-08-09)


### Miscellaneous Chores

* Disable app capability presence validation ([#641](https://github.com/appium/appium-uiautomator2-driver/issues/641)) ([7c78543](https://github.com/appium/appium-uiautomator2-driver/commit/7c7854360c142fa8dc846795a13f62203b572b02))

## [2.29.3](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.2...v2.29.3) (2023-07-29)


### Miscellaneous Chores

* Bump chromedriver ([4ec1624](https://github.com/appium/appium-uiautomator2-driver/commit/4ec162400ac02a9ed4720608f0d11d239e9aa9d7))

## [2.29.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.1...v2.29.2) (2023-07-03)


### Miscellaneous Chores

* Bump server version ([583630f](https://github.com/appium/appium-uiautomator2-driver/commit/583630f8d8f9b3f0259a362b50a04313e966631a))

## [2.29.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.29.0...v2.29.1) (2023-06-29)


### Miscellaneous Chores

* Bump the server version ([c202967](https://github.com/appium/appium-uiautomator2-driver/commit/c202967482a3748a12be70edec87fb518766a638))

## [2.29.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.28.1...v2.29.0) (2023-06-25)


### Features

* Allow to take screenshots of multiple Android displays ([#628](https://github.com/appium/appium-uiautomator2-driver/issues/628)) ([3501892](https://github.com/appium/appium-uiautomator2-driver/commit/3501892dcea9fec90dfedb38700888542e3f96f3))

## [2.28.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.28.0...v2.28.1) (2023-06-23)


### Miscellaneous Chores

* Bump appium-adb version ([#632](https://github.com/appium/appium-uiautomator2-driver/issues/632)) ([2897505](https://github.com/appium/appium-uiautomator2-driver/commit/28975051d10dbaf5316a60ab3ed237dd4edb2d4c))

## [2.28.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.27.0...v2.28.0) (2023-06-22)


### Features

* Optimize server packages installation ([#631](https://github.com/appium/appium-uiautomator2-driver/issues/631)) ([ddfceab](https://github.com/appium/appium-uiautomator2-driver/commit/ddfceab31ac64afe67219537f7fe3f8d03bbfb28))

## [2.27.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.26.3...v2.27.0) (2023-06-21)


### Features

* add the description of setting API snapshotMaxDepth ([#629](https://github.com/appium/appium-uiautomator2-driver/issues/629)) ([c74ad63](https://github.com/appium/appium-uiautomator2-driver/commit/c74ad638af2bddd107bb774c76f2683acb7a8a07))

## [2.26.3](https://github.com/appium/appium-uiautomator2-driver/compare/v2.26.2...v2.26.3) (2023-06-21)


### Bug Fixes

* mobila: lock ([#630](https://github.com/appium/appium-uiautomator2-driver/issues/630)) ([de15791](https://github.com/appium/appium-uiautomator2-driver/commit/de157919d02cafdb85218be957b9b7e390efcd78))

## [2.26.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.26.1...v2.26.2) (2023-06-16)


### Miscellaneous Chores

* bump android driver ([ad80174](https://github.com/appium/appium-uiautomator2-driver/commit/ad8017480bba8e3024da87a7ff9a891618fb5e3f))

## [2.26.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.26.0...v2.26.1) (2023-06-13)


### Bug Fixes

* make releaseActions to a no-op ([#625](https://github.com/appium/appium-uiautomator2-driver/issues/625)) ([740f90a](https://github.com/appium/appium-uiautomator2-driver/commit/740f90ae41ad761de6dfab92ef61b279fcad2cef))

## [2.26.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.25.3...v2.26.0) (2023-06-11)


### Features

* Add extensions for scheduled actions ([#616](https://github.com/appium/appium-uiautomator2-driver/issues/616)) ([3e1c24d](https://github.com/appium/appium-uiautomator2-driver/commit/3e1c24da84d7bc2084b32addad305575c252f43b))

## [2.25.3](https://github.com/appium/appium-uiautomator2-driver/compare/v2.25.2...v2.25.3) (2023-06-08)


### Miscellaneous Chores

* add logging for mjpeg broadcast request ([#622](https://github.com/appium/appium-uiautomator2-driver/issues/622)) ([da64bf5](https://github.com/appium/appium-uiautomator2-driver/commit/da64bf5ba2ed1ea95a6c2292d9ea557bd8229f4f))

## [2.25.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.25.1...v2.25.2) (2023-06-02)


### Miscellaneous Chores

* Bump appium-adb ([30ea8ae](https://github.com/appium/appium-uiautomator2-driver/commit/30ea8ae511e241743b5787cc157467eb87a38b1e))

## [2.25.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.25.0...v2.25.1) (2023-05-24)


### Bug Fixes

* Update extension command name ([0e488f4](https://github.com/appium/appium-uiautomator2-driver/commit/0e488f4615ea2dbc9744b6be8ae08faa82eed49e))

## [2.25.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.24.2...v2.25.0) (2023-05-22)


### Features

* Add a wrapper over status bar commands ([#615](https://github.com/appium/appium-uiautomator2-driver/issues/615)) ([7ec9f8c](https://github.com/appium/appium-uiautomator2-driver/commit/7ec9f8c3582820ea37322113024d758b8752b3e5))

## [2.24.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.24.1...v2.24.2) (2023-05-22)


### Bug Fixes

* Mobile method name ([896ade4](https://github.com/appium/appium-uiautomator2-driver/commit/896ade4bc74f049dda813a6ed675141919d25437))

## [2.24.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.24.0...v2.24.1) (2023-05-16)


### Miscellaneous Chores

* Bump android-driver component ([e416860](https://github.com/appium/appium-uiautomator2-driver/commit/e4168608bcfc56440937b1f3bdb10a154392d51b))

## [2.24.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.23.0...v2.24.0) (2023-05-05)


### Features

* Add mobile wrapper for performance data collectors ([#613](https://github.com/appium/appium-uiautomator2-driver/issues/613)) ([cfd13f8](https://github.com/appium/appium-uiautomator2-driver/commit/cfd13f8e3d2cec60c0c0379e8336f3a62753cd96))

## [2.23.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.22.1...v2.23.0) (2023-04-30)


### Features

* Add mobile wrappers for GPS and notification helpers ([#608](https://github.com/appium/appium-uiautomator2-driver/issues/608)) ([97c2989](https://github.com/appium/appium-uiautomator2-driver/commit/97c2989bcf469bb45e735237fe91c4797f2403ea))

## [2.22.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.22.0...v2.22.1) (2023-04-28)


### Bug Fixes

* Extension name ([4804648](https://github.com/appium/appium-uiautomator2-driver/commit/48046485c9b54108310bbcfe85710f6737b2fe3e))

## [2.22.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.21.0...v2.22.0) (2023-04-28)


### Features

* Add more mobile extensions ([#606](https://github.com/appium/appium-uiautomator2-driver/issues/606)) ([55a1e79](https://github.com/appium/appium-uiautomator2-driver/commit/55a1e798ac73c812ad7cc0d8897d330f9d51c2b0))

## [2.21.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.20.0...v2.21.0) (2023-04-27)


### Features

* Add mobile wrappers for getDisplayDensity and getSystemBars extensions ([#605](https://github.com/appium/appium-uiautomator2-driver/issues/605)) ([0e8a4cf](https://github.com/appium/appium-uiautomator2-driver/commit/0e8a4cf24540ec44569422c60c50367c3cc69888))

## [2.20.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.19.0...v2.20.0) (2023-04-26)


### Features

* Add mobile wrappers for returning the current package and activity names ([#604](https://github.com/appium/appium-uiautomator2-driver/issues/604)) ([ad9f21a](https://github.com/appium/appium-uiautomator2-driver/commit/ad9f21a3eeedc75346059306de02a64234fd76ad))

## [2.19.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.18.0...v2.19.0) (2023-04-25)


### Features

* Add mobile wrapper for backgroundApp ([#603](https://github.com/appium/appium-uiautomator2-driver/issues/603)) ([925f775](https://github.com/appium/appium-uiautomator2-driver/commit/925f77598db5a0edd3d253cf0d3477e6ebddbca6))

## [2.18.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.17.0...v2.18.0) (2023-04-20)


### Features

* Add mobile methods for lock and isLocked ([#600](https://github.com/appium/appium-uiautomator2-driver/issues/600)) ([24e90b2](https://github.com/appium/appium-uiautomator2-driver/commit/24e90b217e0e2ab807184c9e28a82e55027e9e65))

## [2.17.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.16.0...v2.17.0) (2023-04-20)


### Features

* Add mobile extension for pressKey action ([#597](https://github.com/appium/appium-uiautomator2-driver/issues/597)) ([093edec](https://github.com/appium/appium-uiautomator2-driver/commit/093edecacb7750f2d74b9abf6d54e20bbd76c1c1))

## [2.16.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.15.0...v2.16.0) (2023-04-20)


### Features

* Add mobile extensions for on-screen keyboard ([#594](https://github.com/appium/appium-uiautomator2-driver/issues/594)) ([09e839e](https://github.com/appium/appium-uiautomator2-driver/commit/09e839e7d85b3845de4f6d3fa12896144e01caa2))

## [2.15.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.14.0...v2.15.0) (2023-04-15)


### Features

* Add 'mobile: getAppStrings' extension ([#593](https://github.com/appium/appium-uiautomator2-driver/issues/593)) ([0705269](https://github.com/appium/appium-uiautomator2-driver/commit/07052696f9926b24a0343e2ab7aa7656cffc860b))

## [2.14.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.13.0...v2.14.0) (2023-04-04)


### Features

* add shouldTerminateApp capability ([#591](https://github.com/appium/appium-uiautomator2-driver/issues/591)) ([853acb3](https://github.com/appium/appium-uiautomator2-driver/commit/853acb3d9848361a86b9d3246fada138f07434ce))

## [2.13.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.12.7...v2.13.0) (2023-04-04)


### Features

* Add setConnectivity and getConnectivity extensions ([#590](https://github.com/appium/appium-uiautomator2-driver/issues/590)) ([f281a40](https://github.com/appium/appium-uiautomator2-driver/commit/f281a400c0097abe20fc8a852f244af775b112b1))

## [2.12.7](https://github.com/appium/appium-uiautomator2-driver/compare/v2.12.6...v2.12.7) (2023-03-24)


### Bug Fixes

* chromedriver version comparison in the chromedriver download ([#587](https://github.com/appium/appium-uiautomator2-driver/issues/587)) ([3aa3c84](https://github.com/appium/appium-uiautomator2-driver/commit/3aa3c848012149d0997b5c0f70e8bcf9daba0328))

## [2.12.6](https://github.com/appium/appium-uiautomator2-driver/compare/v2.12.5...v2.12.6) (2023-02-22)


### Miscellaneous Chores

* Bump android-driver ([77b3120](https://github.com/appium/appium-uiautomator2-driver/commit/77b3120d03c6d8e275f0a43c6f322c79619d5fb6))

## [2.12.5](https://github.com/appium/appium-uiautomator2-driver/compare/v2.12.4...v2.12.5) (2023-02-21)


### Bug Fixes

* actually publish reset script ([a2bc02f](https://github.com/appium/appium-uiautomator2-driver/commit/a2bc02f8956590e3e02b22d75ca412174e6341f9)), closes [appium/appium#501](https://github.com/appium/appium/issues/501)

## [2.12.4](https://github.com/appium/appium-uiautomator2-driver/compare/v2.12.3...v2.12.4) (2023-02-16)


### Miscellaneous Chores

* remove unused unicodeKeyboard as uia2 ([#581](https://github.com/appium/appium-uiautomator2-driver/issues/581)) ([605383f](https://github.com/appium/appium-uiautomator2-driver/commit/605383f581919ab546e62368937295b48a97521e))

## [2.12.3](https://github.com/appium/appium-uiautomator2-driver/compare/v2.12.2...v2.12.3) (2023-02-02)


### Miscellaneous Chores

* bump chromedriver ([21003b3](https://github.com/appium/appium-uiautomator2-driver/commit/21003b30905778b770536bf950b7eebc8a9decf3))

## [2.12.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.12.1...v2.12.2) (2023-01-12)


### Bug Fixes

* specify supported non-standard commands in newMethodMap ([8a51004](https://github.com/appium/appium-uiautomator2-driver/commit/8a5100486cc3d39c0a8f0e77b2eb574ce1a01e04))

## [2.12.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.12.0...v2.12.1) (2022-12-24)


### Miscellaneous Chores

* Bump android-driver ([1527434](https://github.com/appium/appium-uiautomator2-driver/commit/152743477f7968724598b5b80dd06cf01f30d21f))

## [2.12.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.11.1...v2.12.0) (2022-12-08)


### Features

* Add forceAppLaunch capability ([#569](https://github.com/appium/appium-uiautomator2-driver/issues/569)) ([8af938e](https://github.com/appium/appium-uiautomator2-driver/commit/8af938e361ed7f2821756fd3466ea97761714104))

## [2.11.1](https://github.com/appium/appium-uiautomator2-driver/compare/v2.11.0...v2.11.1) (2022-12-01)


### Miscellaneous Chores

* update releaserc ([#566](https://github.com/appium/appium-uiautomator2-driver/issues/566)) ([ffb04bd](https://github.com/appium/appium-uiautomator2-driver/commit/ffb04bda088bb9b21e4b179c985245c1c72da577))

# [2.11.0](https://github.com/appium/appium-uiautomator2-driver/compare/v2.10.2...v2.11.0) (2022-11-30)


### Features

* Add support of updated changePermissions args ([#565](https://github.com/appium/appium-uiautomator2-driver/issues/565)) ([df51a96](https://github.com/appium/appium-uiautomator2-driver/commit/df51a9610c4c33f99feaabe29793003063a26f95))

## [2.10.2](https://github.com/appium/appium-uiautomator2-driver/compare/v2.10.1...v2.10.2) (2022-11-06)
