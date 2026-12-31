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

| Requested `pointerType` | WebDriver | Native Appium session | Direct Android server request |
| --- | --- | --- | --- |
| Omitted | Mouse | Finger | Finger |
| `touch` | Touch | Finger | Finger |
| `mouse` | Mouse | Finger | Mouse |
| `pen` | Pen | Stylus | Stylus |

Some clients default to `mouse` for finger gestures. The driver keeps those
gestures working by converting them to touch before forwarding the request.
A direct request to the device server bypasses this conversion. A `wheel`
source is independent of this mapping.

Use one pointer type per request. For stylus contact, repeat
`parameters.pointerType: "pen"` on each request, including the release.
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

Use `DELETE /session/{sessionId}/actions` (Release Actions) to lift held fingers.
A release can trigger a click. Use `pointerCancel` to interrupt a touch gesture.
Android cancels all fingers in the same touch stream together. Pair each
`keyDown` with a `keyUp` instead of relying on touch cleanup to release a key.

If you skip server installation, check the version on the device. Older servers
may lack the release endpoint or reject a pen release sent in a later request.
Server 11.10.9, for example, rejects a separate pen `pointerUp`.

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
