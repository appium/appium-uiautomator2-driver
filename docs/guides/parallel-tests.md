---
hide:
  - toc

title: Testing in Parallel
---

The UiAutomator2 driver supports running multiple sessions in parallel. This can be implemented in
two ways:

* Multiple Appium server processes with a single session each
* Single Appium server process with multiple sessions (uses less resources and ensures better
  control over running sessions)

Note that a single device under test should only be used in one session at a time.
If a new session is started for a device that is already used by another session of the same Appium
server, the older session is deleted, even if it has not finished starting yet.

!!! warning

    The new session waits a limited time for the cleanup of the older one. It does not wait for its
    startup. A startup step that is already running, like an app installation or the device setup,
    cannot be cancelled and may still affect the new session, no matter how long it takes. Make sure
    that the older session has finished or failed before starting a new one for the same device.

!!! tip

    If testing in parallel is _not_ required, consider enabling the [`--session-override`](https://appium.io/docs/en/latest/reference/cli/server/)
    Appium server flag, which ensures deletion of all existing sessions when a new one is started.

## Important Capabilities

In order to avoid issues when running parallel sessions, several capabilities should be explicitly
specified in each session, and must have a unique value among all parallel sessions: 

* [`appium:udid`](../reference/capabilities.md#udid) - for real devices
* [`appium:avd`](../reference/capabilities.md#avd) - for emulators
* [`appium:systemPort`](../reference/capabilities.md#systemport)
* [`appium:chromedriverPort`](../reference/capabilities.md#chromedriverport) - if using hybrid/webview mode
* [`appium:mjpegServerPort`](../reference/capabilities.md#mjpegserverport) - if using MJPEG streams
