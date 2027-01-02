# Accepted W3C Actions corpus on Android

This opt-in suite compares the HTTP responses for T-S-001 and T-V-001 through T-V-011.
It sends each case as raw JSON in its own native session against the local UiAutomator2 driver.
The checks cover status, success value and specified error fields. The corpus leaves native
applicability unassessed. This run provides no evidence about logical events, state, timing,
OS events or full W3C conformance.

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
and verifies the complete export before selecting the 12 cases. The lock identifies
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
