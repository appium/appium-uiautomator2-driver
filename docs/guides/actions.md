# W3C Actions in native Android contexts

Use [WebDriver Actions](https://www.w3.org/TR/webdriver2/#actions) to coordinate
input devices in a native app. WebView actions follow the browser driver's rules.

## Supported input sources

Send an `actions` array to `POST /session/{sessionId}/actions`. Each source has a
unique string `id`. Actions at the same index run in the same tick. Use `pause`
to keep one source idle while another acts. Durations are in milliseconds.

| Source | Actions | Android use |
| --- | --- | --- |
| `pointer` | `pointerMove`, `pointerDown`, `pointerUp`, `pointerCancel`, `pause` | Tap, drag, use a stylus or coordinate several fingers |
| `key` | `keyDown`, `keyUp`, `pause` | Press keys and hold modifiers during a gesture |
| `wheel` | `scroll`, `pause` | Scroll a view horizontally or vertically |
| `none` | `pause` | Set the duration of a tick without sending an input event |

For example, tap a point inside the app. Use a different source ID for each finger.

```json
{
  "actions": [
    {
      "type": "pointer",
      "id": "finger",
      "parameters": {"pointerType": "touch"},
      "actions": [
        {"type": "pointerMove", "origin": "viewport", "x": 180, "y": 350, "duration": 0},
        {"type": "pointerDown", "button": 0},
        {"type": "pointerUp", "button": 0}
      ]
    }
  ]
}
```

## Pointer input through Appium

Reuse the same ID and pointer type across requests to continue a gesture. A
`pointerUp` with another ID cannot release the original contact.

Some clients send `mouse` for finger gestures. To keep these gestures working,
the driver converts all pointer sources to touch by default. Set
[`appium:useNativePointerTypes`](../reference/capabilities.md#usenativepointertypes)
to `true` when creating the session to use an Android mouse or stylus.

| Requested `pointerType` | WebDriver | Appium default | Appium with capability enabled | Direct Android server request |
| --- | --- | --- | --- | --- |
| Omitted | Mouse | Touch | Touch | Touch |
| `touch` | Touch | Touch | Touch | Touch |
| `mouse` | Mouse | Touch | Mouse | Mouse |
| `pen` | Pen | Touch | Stylus | Stylus |

If a client fills in `mouse`, the driver treats it as an explicit mouse request.
With the capability enabled, malformed `parameters` or an unsupported
`pointerType` produce an `invalid argument` error before any input is sent.
Direct server requests bypass the driver. The capability does not affect
`wheel` sources or WebView actions.

Use one pointer type per request. Only touch supports multiple simultaneous
pointers. Repeat the explicit mouse or pen type on each request, including the release.
Apps can identify a stylus via `MotionEvent.TOOL_TYPE_STYLUS`.

Use `button: 0` for the pen tip. Android reports contact through the motion action
and leaves `buttonState` at zero. Use `button: 2` for the barrel button. While held,
it sets [`BUTTON_STYLUS_PRIMARY`](https://developer.android.com/reference/android/view/MotionEvent#BUTTON_STYLUS_PRIMARY)
(32). Use the same [button number](https://www.w3.org/TR/pointerevents/#the-button-property)
for `pointerDown` and `pointerUp`.

## Coordinates and Android extensions

For portable actions, supply both `x` and `y` on every move and a `button` on
every press and release. The Android driver accepts these shortcuts for compatibility.

| Input | Behavior when omitted |
| --- | --- |
| `pointerMove` with an element origin | Each missing offset defaults to zero. Omit both to target the center. |
| `pointerMove` with `origin: "pointer"` | Each missing offset defaults to zero relative to the current position. |
| `pointerMove` with `origin: "viewport"` or no origin | Both coordinates are required. |
| `pointerDown` or `pointerUp` | A missing `button` defaults to 0. |

Use the standard `pressure` property for contact pressure. The Android-specific
`size` property sets [MotionEvent size](https://developer.android.com/reference/android/view/MotionEvent#getSize()).
It represents a normalized contact area, separate from WebDriver's `width` and
`height`. Use values from 0 to 1 for both `pressure` and `size`.

For a single gesture such as `mobile: clickGesture` or `mobile: swipeGesture`,
see [Execute Methods](../reference/execute-methods.md). These commands run
separately from the Actions sequence.

## Release and Android limitations

Use `DELETE /session/{sessionId}/actions` (Release Actions) to lift held fingers,
mouse buttons and pen contacts.
A release can trigger a click. Use `pointerCancel` to interrupt a touch gesture.
Android cancels all fingers in the same touch stream together. Pair each
`keyDown` with a `keyUp` instead of relying on touch cleanup to release a key.

If you skip server installation, check the version on the device. Older servers
may lack the release endpoint or reject a pen release sent in a later request.
This driver depends on `appium-uiautomator2-server` 11.10.16 or a compatible
newer release. If you manage the server yourself, update it before enabling native
pointer types.

Android can resample fast moves. On Android 8, the coordinates delivered to
the app can differ slightly from the requested point. Aim inside small targets,
away from their edges, and check the resulting view state.

## Scroll an Android view

Use `wheel` with a `scroll` action. Supply both coordinates and both deltas in
pixels. Choose a point inside a scrollable view on the selected display. The
origin can be the viewport or an element. A scroll can last up to 60,000 ms.
Android delivers `ACTION_SCROLL` and the view determines how far it moves.
See [Mouse Wheel Scrolling](input-events.md#mouse-wheel-scrolling) for an
example and [Android Input Events](input-events.md) for event sequences.
