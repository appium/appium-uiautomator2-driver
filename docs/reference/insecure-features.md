---
title: Insecure Features
---

Some [insecure driver features](https://appium.io/docs/en/latest/guides/security/) are disabled by
default. They can be enabled upon launching Appium as follows:
```
appium --allow-insecure uiautomator2:<feature-name>
```
or
```
appium --relaxed-security
```

For other insecure feature names recognized by the Appium server, see
[their Appium docs reference page](https://appium.io/docs/en/latest/reference/cli/insecure-features/).

## `adb_listen_all_network`

Allows enabling the underlying `adb` instance to listen on all network interfaces using the
[`appium:adbListenAllNetwork`](./capabilities.md#adblistenallnetwork) capability.

Available since driver version 6.7.0.

## `adb_screen_streaming`

Enables broadcasting the device screen over MJPEG using the [`mobile: startScreenStreaming`](./execute-methods.md#mobile-startscreenstreaming)
execute method.

!!! warning "Deprecated"
    This feature is deprecated and will be removed in a future version, together with the GStreamer-based
    [`mobile: startScreenStreaming`](./execute-methods.md#mobile-startscreenstreaming) and
    [`mobile: stopScreenStreaming`](./execute-methods.md#mobile-stopscreenstreaming) methods that it guards.
    Use [`mobile: startMediaStream`](./execute-methods.md#mobile-startmediastream) instead, which
    does not require this feature.

## `adb_shell`

Enables shell-related functionality for the underlying `adb` instance. Can be used in execute
methods like [`mobile: shell`](./execute-methods.md#mobile-shell).

## `app_path_wildcards`

Enables glob wildcard expansion in the filename segment of local paths provided via the
[`appium:app`](./capabilities.md#app) and [`appium:otherApps`](./capabilities.md#otherapps)
capabilities (`--allow-insecure uiautomator2:app_path_wildcards`). When disabled, wildcard
characters are treated as literal path characters.

With this feature enabled, a session client can enumerate and select any `.apk` or `.apks` file
in any directory readable by the Appium process (for example, by probing filename prefixes such
as `/dir/a*` or `/dir/ab*`), and install the selected file on the client's device. Only enable
this on trusted or single-tenant hosts.

Available since driver version 10.6.0.

## `chromedriver_allow_any_executable`

Allows running any ChromeDriver (or Microsoft Edge WebDriver) executable, skipping the verification
of its SHA-256 checksum. By default, only the builds distributed by Google or Microsoft (and the ones
downloaded by the driver itself if [`chromedriver_autodownload`](#chromedriver_autodownload) is
enabled) are allowed to run. Only relevant in a webview context.

Available since driver version 10.0.0. Refer to the [Hybrid Mode guide](../guides/hybrid.md#executable-verification)
for more details.

## `chromedriver_autodownload`

Enables automatic download of a ChromeDriver binary compatible with the active webview. Only
relevant in a webview context.

Refer to the [Hybrid Mode guide](../guides/hybrid.md) for more details.

## `emulator_console`

Enables execution of Android emulator telnet console interface commands using the
[`mobile: execEmuConsoleCommand`](./execute-methods.md#mobile-execemuconsolecommand) execute
method. Not relevant for real devices.

## `get_server_logs`

Enables retrieval of Appium server logs using the [getLogEvents](https://appium.io/docs/en/latest/reference/api/appium/#getlogevents)
endpoint and the [`log.entryAdded`](./bidi.md#logentryadded) BiDi event.

## `set_stylus_handwriting`

Enables toggling the Android stylus handwriting feature using the [`mobile: setStylusHandwriting`](./execute-methods.md#mobile-setstylushandwriting)
execute method.

Available since driver version 7.1.0.
