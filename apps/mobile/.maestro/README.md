# Maestro E2E smoke suite

Headless flows that drive the **dev client** on a booted iOS simulator through the
core attendee workflows. They complement the Vitest pure-logic tests (which can't
render) by exercising real navigation, the local-first check-in path, and the
form guard on device.

## Running

```sh
# one booted simulator with the dev client installed + signed in to a workspace
cd apps/mobile
maestro test .maestro/smoke.yaml            # a single flow
maestro test .maestro                       # all flows
```

`takeScreenshot` writes numbered PNGs to the working directory; they're
git-ignored (`/*.png`).

## Flows

| Flow                | Proves                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| `smoke`             | Boots authenticated; the redesigned list renders.                     |
| `account-nav`       | Tab bar navigates to Account and back to the list.                    |
| `detail-checkin`    | Attendee detail renders; check-in → "waiting to save" → undo.         |
| `filters`           | Filter sheet opens, applies a filter, and clears it.                  |
| `create-form`       | Create form renders + accepts input; a dirty form isn't silently lost.|

## Dev-client gotchas baked into the selectors

These are Maestro/dev-client realities, not app bugs — keep them in mind before
"fixing" a selector:

- **List rows** (FlashList) expose a single composed `accessibilityLabel`
  (`name, id, guestlist, …`), so a row is matched by that whole label and tapped
  by position, not by its bare name.
- **Text matches are full-string regex.** Decorated text needs `.*`
  (e.g. `"Checked in.*"` for `Checked in · waiting to save`).
- **`Section` titles are uppercased** in the component (`SYNC`, `WORKSPACE`).
- **The filter sheet is a native `pageSheet` Modal** presented in a separate
  window the driver doesn't traverse — its rows are tapped by position and the
  outcome is asserted on the main screen (the filter button's active label).
- **The check-in button** lives in a sticky footer that isn't reliably matched by
  text; it's tapped by position and the resulting state is asserted via the
  panel's status text. `detail-checkin` self-normalizes so a leftover check-in
  doesn't make it non-deterministic.
- **The attendee filter is persisted** (survives relaunch), so `filters` clears
  itself at the end — otherwise it leaks into the other flows.
- **The header back button is covered by the dev-menu gear overlay** on the dev
  client, so the discard *dialog* (only raised by a committed pop) can't be
  driven here; the guard's dialog logic is covered by unit tests. `create-form`
  instead proves the reproducible safety property: an edge-swipe back keeps the
  typed data.
