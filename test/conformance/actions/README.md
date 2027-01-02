# Accepted W3C Actions corpus on Android

This opt-in suite compares the HTTP responses for T-S-001 and T-V-001 through T-V-011.
It sends each case as raw JSON in its own native session against the local UiAutomator2 driver.
The checks cover status, success value and specified error fields. The corpus leaves native
applicability unassessed. This run provides no evidence about logical events, state, timing,
OS events or full W3C conformance.

## Retrieve the pinned data once

From a clean driver checkout, run the following in a POSIX shell. Git and network access
are needed only for this retrieval and normal dependency installation. The driver test
reads the separately versioned [lock](actions.lock.json).

```sh
set -eu
export APPIUM_ACTIONS_WORK="$(mktemp -d)"
export APPIUM_ACTIONS_EXPORT="$APPIUM_ACTIONS_WORK/actions"
distribution=d7b0d38b3d4fe444be5ee6a93882cf94f0ff4512
git init -q "$APPIUM_ACTIONS_WORK/source"
git -C "$APPIUM_ACTIONS_WORK/source" remote add origin https://github.com/appium/appium.git
git -C "$APPIUM_ACTIONS_WORK/source" fetch --no-tags --depth=1 --filter=blob:none origin "$distribution"
test "$(git -C "$APPIUM_ACTIONS_WORK/source" rev-parse FETCH_HEAD)" = "$distribution"
git -C "$APPIUM_ACTIONS_WORK/source" archive --format=tar \
  --output="$APPIUM_ACTIONS_WORK/actions.tar" \
  "$distribution:packages/driver-conformance/w3c/actions"
mkdir "$APPIUM_ACTIONS_EXPORT"
tar -xf "$APPIUM_ACTIONS_WORK/actions.tar" -C "$APPIUM_ACTIONS_EXPORT"
```

Keep the export outside the checkout. For offline reruns, set `APPIUM_ACTIONS_EXPORT`
to that retained directory. The suite validates it on every run, including the full file
manifest, separate review ledger and acceptance metadata. Setup fails if validation fails.
The distribution SHA above identifies the retrieval source. The lock names the acceptance
commit, `2376fd976209a95ad8c5c9cb092b18c345b2f3c9`. Content validation leaves Git history
unchecked.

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

In another terminal in the same checkout, run the strict suite.

```sh
export APPIUM_ACTIONS_EXPORT=/absolute/path/to/actions
export APPIUM_ACTIONS_UDID=emulator-5580
export APPIUM_ACTIONS_URL=http://127.0.0.1:4723
npm run e2e-test:actions-conformance
```

The output names each stable vector ID and reports the corpus identity. A conformance
difference gives the expected and actual response fields and a nonzero exit. A failed
setup, HTTP transport error or session failure also gives a nonzero exit with the failing
operation. The suite serializes cases and deletes each created session. Stop the Appium
server and shut down your disposable emulator after the run.

## Update the pin intentionally

Review the replacement corpus and its acceptance first. Copy the reviewed lock byte for
byte, update its SHA-256 and the immutable distribution commit in the consumer, and update
this example. Recheck the specification identity and each selected vector's applicability
for the new revision. Retrieve a fresh export, run the offline unit tests and rerun the
strict Android suite before committing the new pin.
