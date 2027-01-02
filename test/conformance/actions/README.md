# Accepted W3C Actions corpus on Android

The default run checks 53 HTTP cases from the accepted corpus. A separate mode replays
30 cases for observation. Run either group or select one exact vector ID. Each starts
a fresh native session on a dedicated emulator. Only the HTTP status and specified
success value or error fields are compared. The corpus leaves native applicability
unassessed. A match cannot establish that the right internal branch ran, a key reached
its target, or state, events and timing were correct.

## Coverage of all 177 vectors

| Cases | Setup and observation |
| --- | --- |
| 12 strict | T-S-001 and T-V-001–011 start with a fresh session. |
| 27 strict | T-V-012–025, 027–029, 033 and T-W-001–009 send malformed input after idle setup. A matching error may have another cause, such as lack of scrollIntoView support. |
| 14 strict | T-K-001, 003, 005, 006, 008, 009, T-M-001–006 and T-X-004, 016 use idle keyboards. Compare each response in order within the same session. |
| 6 observations | T-S-002 attempts key-to-wheel ID reuse. T-S-004 requests a mouse, which the default driver converts to touch. T-S-003, T-K-002 and T-M-007 send a keyDown to approximate held state. T-K-007 depends on the focused target. |
| 3 observations | T-V-030–032 send literal element references without a DOM fixture. |
| 21 observations | T-S-017, T-T-001–005, 008, T-W-011–018 and T-X-001–003, 005, 006, 008 have unresolved HTTP outcomes. No CSS viewport or DOM assumptions are verified. Stop a sequence on an error. |
| 6 excluded commands | T-S-005–008 require a closed child browsing context or a notifying alert handler. T-V-026 and T-W-010 carry extreme duration or delta values. Keep those in parser tests and never inject them. |
| 88 excluded algorithms | Constructor, processing, duration, dispatch, release and coordinate cases need internal probes or browser fixtures. They supply no command verdict. |

Idle setup sends an empty action sequence for each named source with its declared type.
A 200 response with null confirms only the setup response. Registration, pressed keys,
pointer identity and the cancel list are invisible over HTTP. An idle setup is a working
assumption for response checks. Cases whose result depends on proving retained state
are observations. The replay never borrows assertions from a linked algorithm case.
After prepared cases and observations, attempt Release Actions before deleting the session.

## Prepare the reader and data

Use the [standalone reader](https://github.com/appium/appium/blob/99de91ae6051a5546f73623aab42156e199dbea0/packages/driver-conformance/scripts/consumer.mjs)
from [Appium's conformance package](https://github.com/appium/appium/pull/23471).
Keep a reviewed copy outside the export. The suite verifies the reader's SHA-256
before importing its bytes. It also pins the [lock](actions.lock.json) independently.
Of the two test commands, only the explicit fetch contacts GitHub. It needs Git and tar.

If you already have the reader commit locally, extract the file with the following
command in the test terminal. Otherwise save the raw reader from the link above.

```sh
export APPIUM_ACTIONS_READER="$(mktemp -d)/consumer.mjs"
git -C /path/to/appium show 99de91ae6051a5546f73623aab42156e199dbea0:packages/driver-conformance/scripts/consumer.mjs > "$APPIUM_ACTIONS_READER"
```

Build the checkout using the dependencies below. In the test terminal, set these
variables once and run the fetch command with a new destination.

```sh
export APPIUM_ACTIONS_READER="${APPIUM_ACTIONS_READER:-/absolute/path/to/consumer.mjs}"
export APPIUM_ACTIONS_EXPORT="$(mktemp -d)/actions"
npm run fetch:actions-conformance
```

The command checks distribution commit `d7b0d38b3d4fe444be5ee6a93882cf94f0ff4512`
and verifies the complete export before selecting the two groups. The lock identifies
acceptance commit `2376fd976209a95ad8c5c9cb092b18c345b2f3c9`. Keep both paths set for
offline reruns. Every run rechecks the manifest, ledger, acceptance chain and references.
The offline check cannot establish where the copy was obtained or audit Git history.

## Run against a local driver

Use a dedicated disposable Android emulator with a completed boot, an unlocked launcher
and no prompts. Set `APPIUM_ACTIONS_UDID` to its serial from `adb devices -l`. Keep the emulator
idle and reserve both it and the Appium server for this run.

Build and start the server in a terminal from the driver root. These versions reproduce
the verification setup. Use a free loopback port.

```sh
npm install --no-save appium@4.2.0 appium-uiautomator2-server@11.10.17
npm run build
export APPIUM_HOME="$(mktemp -d)"
npx --no-install appium driver install --source=local "$PWD"
npx --no-install appium --address 127.0.0.1 --port 4723
```

In the test terminal with both paths still set, run the strict suite.

```sh
export APPIUM_ACTIONS_UDID=emulator-5580
export APPIUM_ACTIONS_URL=http://127.0.0.1:4723
npm run e2e-test:actions-conformance
```

To isolate one command sequence or collect the observations, run one of these instead.

```sh
APPIUM_ACTIONS_CASE=T-K-008 npm run e2e-test:actions-conformance
APPIUM_ACTIONS_CASE=T-S-002 npm run e2e-test:actions-conformance
APPIUM_ACTIONS_CASE=observe npm run e2e-test:actions-conformance
```

Unknown and excluded IDs fail before session creation. Observations log the response
for each attempted step and use the test runner's skip marker after replay to avoid
counting a response as a pass. Setup, transport and teardown errors still fail the run.
These commands can inject keys and scroll the foreground app. Use only disposable data.

The output names each stable vector ID and reports the corpus identity. A conformance
difference gives the expected and actual response fields and a nonzero exit. A failed
setup, HTTP transport error or session failure also gives a nonzero exit with the failing
operation. The suite runs serially. HTTP mismatches allow the next case to run after
cleanup. Uncertain session creation or deletion blocks further sessions on the device.
Stop the Appium server and shut down your disposable emulator after the run.

## Update the pin intentionally

Review reader changes separately and update the reader hash in `corpus.ts` only after review.
Review the replacement corpus and its acceptance first. Copy the reviewed lock byte for
byte, update its SHA-256 and the immutable distribution commit in the consumer, and update
this example. Recheck the specification identity and each selected vector's applicability
for the new revision. Retrieve a fresh export, run the offline unit tests and rerun the
strict Android suite before committing the new pin.
