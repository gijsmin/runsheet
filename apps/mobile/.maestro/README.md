# Maestro E2E smoke suite

Headless flows that drive the **dev client** on a booted iOS simulator through
the core attendee workflows. They complement the Vitest pure-logic tests
(which can't render) by exercising real navigation, the local-first check-in
path, and the redesigned single-stack UI on device.

## Running

```sh
# one booted simulator with the dev client installed + signed in, and the
# Northside seed loaded (pnpm db:reset --force)
cd apps/mobile
maestro test .maestro/smoke.yaml            # a single flow
```

Run flows individually — a whole-directory `maestro test .maestro` cannot
pass from any one starting state: `auth.yaml` requires a signed-out app
while every other flow requires signed-in, and `split-view.yaml` is
iPad-only.

`takeScreenshot` writes numbered PNGs to the working directory; they're
git-ignored (`/*.png`).

Hide the dev-menu floating gear before running (it can cover controls):

```sh
xcrun simctl spawn <sim-udid> defaults write events.runsheet.mobile \
  EXDevMenuShowFloatingActionButton -bool NO
```

## Flows

| Flow                | Proves                                                                  |
| ------------------- | ----------------------------------------------------------------------- |
| `smoke`             | Boots authenticated; the overview renders its design anatomy.           |
| `auth`              | Login/forgot-password anatomy + a real admin sign-in. RUN SIGNED OUT (fails fast on the roster otherwise). |
| `account-nav`       | Person icon pushes Account; back returns to the list.                   |
| `detail-checkin`    | Detail renders; per-date check-in → checked in → undo, all by label.    |
| `filters`           | Filter sheet opens over the list; backdrop dismiss leaves it untouched. |
| `empty-states`      | A no-result search shows the search empty state; Clear search restores the roster. |
| `workspace-select`  | Account → Workspace renders the shared list (event counts, offline footer). |
| `create-form`       | Create modal renders, accepts input, Cancel returns to the list.        |
| `item-detail`       | Item row tap opens the detail sheet without disturbing the main window. |
| `split-view`        | iPad only: roster and detail visible side by side after a row tap. Run against a booted iPad simulator (`maestro --udid <ipad> test .maestro/split-view.yaml`); skip on iPhone. |

Secure-entry gotcha (baked into `auth.yaml`): the password field drops
synthetic typing when it blurs while secure, and the open keyboard covers
the submit button — reveal with "Show password" first and submit with the
keyboard's return key.

## Dev-client gotchas baked into the selectors

These are Maestro/dev-client realities, not app bugs — keep them in mind
before "fixing" a selector:

- **List rows** (FlashList) expose a single composed `accessibilityLabel`
  (`name, id, guestlist, status…`); match by a leading fragment plus `.*`
  (text matches are full-string regex) and tap by that label.
- **Bottom sheets and dialogs are transparent RN `Modal`s** — separate iOS
  windows Maestro's driver does not traverse. Their content is invisible to
  `hierarchy`/text selectors, `takeScreenshot` can crash while one is open
  (use `xcrun simctl io <udid> screenshot` instead), and point taps into the
  modal window are unreliable across driver restarts. Committed flows assert
  sheet content only via what's visible on the main window; sheet internals
  are covered by unit tests and the design-capture workflow.
- **Point taps use integer percentages** — `"50%,70.5%"` throws
  `NumberFormatException` inside the driver.
- **Router modals (create/edit forms) are normal main-window screens** and
  are fully text-drivable, unlike RN-Modal sheets.
- **Check-in controls are per-date rows** with stable labels
  ("Check in, <date>" / "Undo check-in, <date>"); flows self-normalize
  leftover check-ins instead of assuming a clean slate.
- **The attendee filter persists across relaunches**; `filters` stages
  nothing, so no cleanup is needed.
- **Suite runs can flake.** The iOS driver's synthetic taps and visibility
  polling degrade across many consecutive app launches in one `maestro test
  .maestro` invocation; every flow passes standalone. Rerun the failed flow
  (or restart the maestro daemon) before suspecting the app.
- **Seed dependence:** flows assume the Northside Summer Festival fixture
  (named attendees, "Show Day 1" date names). Reseed with
  `pnpm db:reset --force` if assertions on names fail.
