---
title: W3C Actions
---

The UiAutomator2 driver implements the [W3C WebDriver Actions API](https://www.w3.org/TR/webdriver2/#actions)
for Android. Use it to coordinate several fingers, combine key presses with
pointer input or control how long a gesture lasts. For a single tap, swipe or
pinch, see [Gestures](../reference/execute-methods.md#gestures).

## Input Sources

Send an `actions` array to `POST /session/{sessionId}/actions` in `NATIVE_APP`.
Give each source a unique string `id`. Use one pointer source per finger.
In a WebView, the browser driver handles actions.

| Source | Actions | Native behavior |
| --- | --- | --- |
| `pointer` | `pointerMove`, `pointerDown`, `pointerUp`, `pointerCancel`, `pause` | Tap, drag or coordinate multiple fingers. See [Pointer Types](#pointer-types) for mouse and stylus input. |
| `key` | `keyDown`, `keyUp`, `pause` | Press keys or hold a modifier during a gesture. |
| `none` | `pause` | Wait without sending an input event. |
| `wheel` | `scroll`, `pause` | Scroll a view horizontally or vertically. Android sends `ACTION_SCROLL` and the view determines how far it moves. |

## Timing a Press

This request asks the driver to hold a finger at `(100, 200)` for 400 ms. Choose a point inside
the target view.

```json
{
  "actions": [
    {
      "type": "pointer",
      "id": "finger",
      "parameters": {"pointerType": "touch"},
      "actions": [
        {"type": "pointerMove", "origin": "viewport", "x": 100, "y": 200, "duration": 0},
        {"type": "pointerDown", "button": 0},
        {"type": "pause", "duration": 400},
        {"type": "pointerUp", "button": 0}
      ]
    }
  ]
}
```

### Shared Ticks

Actions at the same index in each source share a tick. The longest pause,
move or scroll sets its duration. A move or scroll with no duration inherits
the tick duration. Use `duration: 0` to move immediately. Specify durations
in whole, nonnegative milliseconds. Actual event times can vary.

You can move the 400 ms wait to a separate `none` source. Each column is one tick.

| Source | Tick 1 | Tick 2 | Tick 3 | Tick 4 |
| --- | --- | --- | --- | --- |
| `finger` | Move to target | Press | Pause 0 ms | Lift |
| `clock` (`none`) | Pause 0 ms | Pause 0 ms | Pause 400 ms | — |

Keep the zero-duration pause on the finger. Without it, the finger lifts at
the start of tick 3, before the wait.

## Pointer Types

Some clients send `mouse` for finger gestures. By default, the driver converts
explicit `mouse` and `pen` sources to touch and preserves extra parameters. Set
[`appium:useNativePointerTypes`](../reference/capabilities.md#usenativepointertypes)
to `true` when creating the session to use an Android mouse or stylus.

| Requested `parameters.pointerType` | WebDriver | Driver default | Driver with opt-in | Directly to UiAutomator2 server |
| --- | --- | --- | --- | --- |
| Omitted | Mouse | Touch | Touch | Touch |
| `touch` | Touch | Touch | Touch | Touch |
| `mouse` | Mouse | Touch | Mouse | Mouse |
| `pen` | Pen | Touch | Stylus | Stylus |

The server validates sources and defaults omitted pointer types to touch.
Malformed `parameters` or an unsupported `pointerType` produce an
`invalid argument` error before dispatch. If a client previously sent
`parameters: null` for a finger, omit `parameters` instead.

The driver keeps the capability local. Direct server requests bypass the
driver. The capability has no effect on wheel sources or WebView actions.

Use one pointer type per request. Only touch supports multiple simultaneous
pointers. Use the same [button number](https://www.w3.org/TR/pointerevents/#the-button-property)
for `pointerDown` and `pointerUp`. A missing `button` defaults to 0.

- Use `button: 0` for a finger or pen tip. Android reports pen contact as
  `MotionEvent.TOOL_TYPE_STYLUS` with `buttonState` 0.
- Use `button: 2` for the pen barrel button. While held, it sets
  [`BUTTON_STYLUS_PRIMARY`](https://developer.android.com/reference/android/view/MotionEvent#BUTTON_STYLUS_PRIMARY) (32).

## Coordinates

Start with a `pointerMove` to a viewport point or a native element. Supply both
`x` and `y` in pixels for portable gestures.

| Move origin | Meaning of `x` and `y` |
| --- | --- |
| `viewport` or omitted | Absolute position from the top-left corner. Both coordinates are required. |
| Native element reference | Offsets from the element's center. Each missing offset defaults to zero. |
| `pointer` | Offsets from the pointer's current position. Each missing offset defaults to zero. |

To drag 120 pixels to the right over 400 ms, replace the finger's pause in
the first example with this move.

```json
{"type": "pointerMove", "origin": "pointer", "x": 120, "y": 0, "duration": 400}
```

On Android 8, the system can resample fast moves. For small targets, use a
slower drag, aim near the center and check the resulting view state.

Use `pressure` for contact pressure and Android's
[`size`](https://developer.android.com/reference/android/view/MotionEvent#getSize())
for contact area. Both range from 0 to 1. The server reads `size` only on
`pointerMove`, independently of WebDriver's `width` and `height`.
`pointerDown` and `pointerUp` can override `pressure` but ignore `size`.

Each `pointerMove` resets any omitted value to 1. To drag with pressure 0.5
and size 0.2, set both on the initial move before `pointerDown` and repeat
them on every move during the drag.

For `scroll`, supply `x`, `y`, `deltaX` and `deltaY` in pixels. Choose a point
inside a scrollable view using a viewport or element origin. The maximum
scroll duration is 60,000 ms.

## Release and Cancellation

To continue a gesture across requests, reuse the source ID and pointer type,
including on `pointerUp`. A different ID cannot release the original contact.
Use `pointerCancel` to interrupt a touch gesture. Android cancels all fingers
in the same touch stream together.

Pair each `keyDown` with a `keyUp` using the same source ID. A held modifier
also affects later requests until you release it. Send
`DELETE /session/{sessionId}/actions` (Release Actions) to release held keys
and pointers in reverse press order. Lifting a pointer can trigger a click.

If you use [`appium:skipServerInstallation`](../reference/capabilities.md#skipserverinstallation),
install the server version bundled with the driver. Older servers may treat
`parameters: null` as a valid touch and dispatch a tap. They may apply modifiers only
within a single request, release keys before pointers or reject a pen release
in a later request.

## Further Reading

- [Android Input Events](input-events.md) explains how Android recognizes taps and other gestures.
- [Mouse Wheel Scrolling](input-events.md#mouse-wheel-scrolling) shows a complete wheel request.
- [Hybrid Applications](hybrid.md) explains how to switch between native and WebView contexts.
