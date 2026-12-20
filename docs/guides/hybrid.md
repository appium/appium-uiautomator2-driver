---
title: Hybrid Applications
---

The UiAutomator2 driver supports automation of hybrid apps that use Chrome-based webviews. This
enables actions such as retrieving the webview-specific page source, as well as finding and
interacting with elements located inside the webview.

All webviews must be properly configured and debuggable in order to be accessible to the driver.
The availability of a particular webview could be easily verified by using the
[Chrome Remote Debugger](https://developer.chrome.com/docs/devtools/remote-debugging/).

## Contexts

Webview-specific information is not directly integrated into the default page source. Instead, the
driver makes use of Appium's [Context Management API](https://appium.io/docs/en/latest/guides/context/),
where each available webview is separated into its own context. As such, in order to interact with
any webview, it is necessary to first switch to its specific context using the context API.

By default, a UiAutomator2 driver session starts in the native context (named `NATIVE_APP`). This
is usually the only context available in native apps. Hybrid apps, however, can have one or more
web contexts in addition to the native context, and each web context can contain zero or more
pages/windows. To retrieve detailed information about these webviews, the driver also provides the
[`mobile: getContexts`](../reference/execute-methods.md#mobile-getcontexts) execute method.

It is also possible to start a session directly in web context by setting the [`browserName`](../reference/capabilities.md#browsername)
and/or [`appium:autoWebview`](../reference/capabilities.md#autowebview) capabilities.

In practice, when switching the application context from native to webview, the UiAutomator2 driver
simply changes the underlying component to which it forwards most API commands:

* Native context: the UiAutomator2 server application
* Webview context: an instance of [ChromeDriver](https://developer.chrome.com/docs/chromedriver)

Refer to [Technologies Used](../overview.md#technologies-used) for more details.

## Web Context Specifics

Switching from the native context to a ChromeDriver-backed web context brings a few benefits and
drawbacks alike:

* Webview-specific page source with web elements, similar to the one in Chrome DevTools
* Support for standard W3C WebDriver element locator strategies
* No support for driver-specific native locator strategies
* No support for endpoints and execute methods proxied to the UiAutomator2 server app

## Managing ChromeDriver

The ChromeDriver instance may require additional configuration before creating a session.

The most important property of this instance is its ChromeDriver version: since Chrome 73
(March 2019), Google requires this version to follow the version of Chromium used to build the
webview under test, and in case of a mismatch, ChromeDriver will simply fail to attach to the
webview (exact matches are not required, but major versions must almost always match).

There are several approaches to obtaining a matching ChromeDriver version:

### Automatic Discovery

The UiAutomator2 driver allows to automatically download the version of ChromeDriver compatible with
the webview under test. This download is initiated upon discovering the webview (either upon
session start or upon switching to the webview context).

However, since this approach allows clients to download files to the Appium server host machine, it
is considered an insecure feature, and requires explicit enablement on the server side via the
[`chromedriver_autodownload`](../reference/insecure-features.md#chromedriver_autodownload) feature
name:

```sh
appium server --allow-insecure uiautomator2:chromedriver_autodownload
```

Once this feature is enabled, no additional configuration is required on the client side.

Further configuration of this behavior is also possible through the [`appium:chromedriverExecutableDir`](../reference/capabilities.md#chromedriverexecutabledir)
and [`appium:chromedriverChromeMappingFile`](../reference/capabilities.md#chromedriverchromemappingfile)
capabilities.

### Using Capabilities

If the target ChromeDriver executable already exists on the host machine, it is possible to simply
provide a path to it using the [`appium:chromedriverExecutable`](../reference/capabilities.md#chromedriverexecutable)
capability.

In order to manually download the correct ChromeDriver executable (for Chrome 73+), refer to the
ChromeDriver [Version Selection](https://developer.chrome.com/docs/chromedriver/downloads/version-selection)
guide.

For Chrome 72 / ChromeDriver 2.46 or earlier, supported Chrome versions can be found under each
entry in the [ChromeDriver release notes](https://developer.chrome.com/docs/chromedriver/downloads).

### Executable Verification

By default, the driver verifies the SHA-256 checksum of a ChromeDriver executable before running it.
The executable must be a build distributed by Google (or by Microsoft, in the case of Microsoft
Edge WebDriver), which is checked against the checksums shipped with the
[`appium-chromedriver`](https://github.com/appium/appium-android/tree/main/packages/chromedriver#executable-verification)
package, or it must have been downloaded by the driver itself using the
[`chromedriver_autodownload`](../reference/insecure-features.md#chromedriver_autodownload) feature.

This verification applies to the executables set via the [`appium:chromedriverExecutable`](../reference/capabilities.md#chromedriverexecutable)
capability and to the ones found in the folder set via [`appium:chromedriverExecutableDir`](../reference/capabilities.md#chromedriverexecutabledir).
Executables that fail the verification are not run.

Custom or self-built ChromeDriver binaries, as well as older builds that are not covered by the
checksums, can only be used by enabling the
[`chromedriver_allow_any_executable`](../reference/insecure-features.md#chromedriver_allow_any_executable)
insecure feature.

## Troubleshooting

### Downloading

In case of issues when downloading ChromeDriver, the underlying `appium-chromedriver` package
allows changing the download CDN. Refer to [its README](https://github.com/appium/appium-chromedriver#custom-binaries-url)
for details.

It may also be necessary to adjust network proxy and firewall settings for the above to work.

### W3C Support

Since ChromeDriver version 75, it defaults to using the W3C protocol, while older versions defaulted to
the Mobile JSON Wire Protocol (MJSONWP). The UiAutomator2 driver only supports W3C, so it enforces
older ChromeDriver versions to also use W3C.

If you encounter a proxy command error like in [this issue](https://github.com/appium/python-client/issues/234),
please update your ChromeDriver version.
