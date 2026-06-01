# 09. i18n, accessibility, and polish

## Goal

Add the `account.*` namespace to the i18n catalog, ensure every
interactive element in the dialog has accessible labels, and apply
mobile + keyboard polish.

## Context

Earlier tasks reference keys without adding them; this task lands
the strings + accessibility refinements as a single reviewable PR.

The i18n layout in this repo is a **flat single file per locale**:
`packages/i18n/src/locales/en.ts` (verified). There is no per-
namespace folder. Add `account.*` keys inside that file. If a
Dutch locale `nl.ts` exists alongside, add the corresponding
entries (verify the locale set before adding).

## Dependencies

- Tasks 03, 04, 05, 06, 07, 08.

## Scope

- Add the `account.*` namespace to
  `packages/i18n/src/locales/en.ts` (and any other locale files
  present, e.g. `nl.ts`):
  - **Shell**: `account.shellTitle` ("Account"),
    `account.close` ("Close").
  - **Tabs (labels)**: `account.tabs.profile.label`
    ("Profile"), `account.tabs.password.label` ("Password"),
    `account.tabs.sessions.label` ("Sessions"),
    `account.tabs.google.label` ("Google account"),
    `account.tabs.notifications.label` ("Notifications").
  - **Tabs (subtitles for placeholders)**:
    `account.tabs.password.subtitle`,
    `account.tabs.sessions.subtitle`,
    `account.tabs.google.subtitle`,
    `account.tabs.notifications.subtitle` (copy as documented
    in spec §UI Notes and task 07).
  - **Profile tab**: `account.profile.subtitle` ("Manage your
    personal account details.").
  - **Profile fields**:
    - `account.profile.firstName.label` ("First name"),
      `account.profile.firstName.helper` (the 120-char limit
      sentence).
    - `account.profile.lastName.label` ("Last name"),
      `account.profile.lastName.helper`.
    - `account.profile.email.label` ("Email address").
    - `account.profile.language.label` ("Language"),
      `account.profile.language.helper`,
      `account.profile.language.options.en` ("English").
    - `account.profile.timezone.label` ("Timezone"),
      `account.profile.timezone.helper`,
      `account.profile.timezone.placeholder`,
      `account.profile.timezone.empty`,
      `account.profile.timezone.unset` ("Not set").
  - **Avatar**:
    - `account.profile.avatar.uploadButton` ("Upload new"),
    - `account.profile.avatar.removeButton` ("Remove"),
    - `account.profile.avatar.helper` ("PNG, JPG, or WebP.
      Max 4 MB." — confirm with task 06's open decision on the
      4 MB vs 5 MB ceiling).
    - `account.profile.avatar.removeConfirm.title`,
      `account.profile.avatar.removeConfirm.body` ("Remove
      your photo? You can upload a new one anytime."),
      `account.profile.avatar.removeConfirm.confirm`.
  - **Coming soon placeholder**:
    `account.placeholders.comingSoon.title` ("Coming soon"),
    `account.placeholders.comingSoon.body` (one short sentence
    indicating the feature is on the roadmap).
  - **Errors**: `account.errors.generic`,
    `account.errors.nameTooLong`,
    `account.errors.timezoneInvalid`,
    `account.errors.avatarUploadFailed`,
    `account.errors.avatarTooLarge`.
- Remove any references in code / docs to the obsolete keys:
  `account.workspaces.*`, `account.email.copy.button`,
  `account.email.changeComingSoon`, `account.security.*`. These
  were specified by the original spec draft and are no longer
  used by the dialog.
- Accessibility checks:
  - The dialog uses `@runsheet/ui` `Dialog`
    (`@base-ui/react/dialog`), which provides focus trap,
    Escape-to-close, and focus restoration. Verify focus returns
    to the user-menu trigger after close (where browser support
    allows).
  - Each tab panel is wrapped in `<section>` with
    `aria-labelledby` pointing at its header.
  - The tab nav uses the `Tabs` primitive (Base UI provides
    `role="tablist"` + `aria-selected`); placeholder tabs are
    selectable — they carry a visible "Coming soon" Badge and
    are NOT `aria-disabled` or HTML `disabled`.
  - Each form input has a `<label>` (or `aria-label`) and
    helper copy associated via `aria-describedby`.
  - The read-only email field uses the HTML `readOnly`
    attribute (not `disabled`) so it stays focusable and
    copyable.
  - The remove-avatar confirm dialog uses the standard
    `@runsheet/ui` `Dialog` primitive with focus trap and
    Escape-to-close.
- Keyboard polish:
  - Tab order follows visual order; focus enters at the first
    focusable element in the active tab.
  - Enter inside an editable Profile field commits that field
    if it has a valid changed value.
  - Escape inside an input restores the last saved value;
    Escape outside any input closes the dialog.
- Mobile polish:
  - The tab nav becomes a horizontally-scrolling pill row
    under the "Account" top bar.
  - The dialog content scrolls inside the dialog; the
    underlying page does not scroll behind the backdrop.
  - The identity block is hidden on mobile (already shown in
    the user menu).
- Toast roles: `role="status"` for non-destructive,
  `role="alert"` for destructive outcomes.

## Non-scope

- New backend keys or activity types.
- Logic changes (those land in their own tasks).

## Implementation Notes

- Follow the i18n conventions established by the existing flat
  `en.ts` file in `packages/i18n/src/locales/`. Do not introduce
  per-namespace files.
- The `translate` helper pattern is the existing usage; no
  runtime locale switching.

## Likely Files / Modules

- `packages/i18n/src/locales/en.ts` (extend).
- (Any other locale file present, e.g. `nl.ts`.)
- `apps/dashboard/src/modules/account/components/*.tsx` (apply
  keys + accessibility attributes if not already wired in
  upstream tasks).

## Acceptance Criteria

- Every documented key is added in `en.ts` and consumed by the
  dialog's components.
- Every interactive element has an accessible label.
- The dialog focus trap, Escape close, and focus restoration
  work.
- Placeholder tab nav items are selectable like Profile;
  arrow-key navigation cycles all five.
- The read-only email field is focusable and copyable.
- Mobile layout has no horizontal page overflow; the dialog
  content scrolls inside the dialog.

## Test Expectations

- The new translation entries are exercised by the existing i18n
  smoke test (or add one if none exists). No additional tests
  required.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Tasks 10 + 11 cover backend and dashboard tests respectively.
