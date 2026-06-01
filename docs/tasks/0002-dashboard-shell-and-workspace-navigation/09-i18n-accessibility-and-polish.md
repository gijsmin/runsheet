# 09. i18n, accessibility, and UI polish

## Status

active after tasks 06-08

## Goal

Make the new 0002 dashboard surfaces consistent with the current i18n package,
accessibility expectations, and design-system guidance.

This task is a focused polish pass after the remaining workspace and event
screens exist. It should not invent new UI architecture or broaden product
scope.

## Current code baseline

Implemented already:

- `@runsheet/i18n` provides typed English keys.
- Existing auth and invitation screens already use the translation package.
- `@runsheet/ui` owns shared visual primitives and must stay copy-free.
- `packages/ui/CLAUDE.md` and `docs/designs/design-system.md` define the
  current UI guidance.

Still missing:

- `packages/i18n/src/locales/en.ts` does not yet contain the workspace shell,
  workspace onboarding/list/create, or events index namespaces.
- New 0002 surfaces need final accessibility review once implemented.
- Mobile shell/list/table behavior needs manual verification.

## Required i18n additions

Add only keys that are consumed by implemented surfaces. The expected
namespaces are:

- `workspaces.new.*`
- `workspaces.select.*`
- `shell.*`
- `events.*`
- `placeholders.*`
- any missing cross-cutting `errors.*`

Do not add a second i18n library, runtime locale switching, plural-rules
library, or speculative keys for future modules.

## Accessibility checklist

- Auth and workspace onboarding pages have one `<main>`.
- Workspace shell pages have one shell-level `<main>`, plus sidebar/topbar
  landmarks from the shared shell.
- Breadcrumbs use `<nav aria-label="Breadcrumb">`.
- Active sidebar links, tabs, and current breadcrumbs use
  `aria-current="page"`.
- Forms have visible labels, field errors, and form-level error banners with
  `role="alert"`.
- React Hook Form focuses the first invalid field on submit failure, or the
  implementation provides an explicit fallback.
- Loading regions use `aria-busy` where a region remains visible during fetch.
- Icon-only controls have localized accessible labels.
- Dropdowns, sheets, dialogs, and popovers use `@runsheet/ui` primitives
  without breaking their built-in keyboard behavior.
- Events table, if implemented as a table, uses real table markup and
  `<th scope="col">`.

## UI polish checklist

- Workspace onboarding/list/create follows the auth/onboarding design language,
  not the workspace shell.
- Workspace shell follows the operator dashboard design language in
  `event-list.png`.
- Compare implemented workspace create against
  `docs/designs/auth/create-organization.png`, translating organization copy to
  workspace copy.
- Compare implemented workspace picker against
  `docs/designs/auth/choose-workspace.png` and
  `docs/designs/auth/choose-workspace.mobile.png`.
- Compare implemented events index states against the four event-list design
  files under `docs/designs/events/`.
- Empty, loading, no-results, and error states use consistent spacing,
  typography, and action hierarchy.
- Mobile widths are checked for:
  - workspace picker
  - create-workspace form
  - workspace shell/sidebar
  - events index
- Table/list text does not overflow or collide at mobile widths.
- No nested cards are introduced.
- No gradients, decorative blobs, or marketing-style hero sections are added.

## Likely files touched

- `packages/i18n/src/locales/en.ts`
- `apps/dashboard/src/routes/_app/**/*.tsx`
- `apps/dashboard/src/components/layout/dashboard-layout.tsx`
- `apps/dashboard/src/components/shell/**/*.tsx`
- `apps/dashboard/src/modules/workspaces/**/*.tsx`
- `apps/dashboard/src/modules/events/**/*.tsx`

## Acceptance criteria

- New user-facing copy for tasks 06-08 is represented in
  `@runsheet/i18n`.
- `@runsheet/ui` still does not import `@runsheet/i18n`.
- New surfaces do not contain hardcoded reusable product copy.
- Accessibility checklist items above have been verified.
- Mobile, tablet, and desktop layout checks are complete.
- Any intentional design deviation is documented in the implementation PR or
  task update.

## Test requirements

- Run:
  - `pnpm --filter @runsheet/dashboard typecheck`
  - `pnpm --filter @runsheet/dashboard test`
  - `pnpm check`

## Out of scope

- Adding new languages.
- Adding Storybook, visual-regression tooling, or browser test frameworks.
- Implementing dark mode beyond not breaking existing token behavior.
- Implementing 0004 files/media.
