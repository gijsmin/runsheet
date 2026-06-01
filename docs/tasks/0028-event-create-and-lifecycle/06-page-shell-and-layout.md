# 06. Page shell and layout

## Spec Section

[0028 §UI Notes](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Replace `apps/dashboard/src/routes/_app/$workspaceSlug/events/new.tsx` with the real Create Event page scaffold.

## Dependencies

- 05.

## Scope

- Route keeps the app shell metadata and renders the create-event page.
- Page container owns form state, readiness, submit, and replace-navigation.
- Use existing route, workspace, router invalidation, and `SettingsPanel` patterns.
- Sections render in this order: basics, dates, guestlists, items.
- No autosave and no create-time image upload.
- Default timezone comes from workspace default timezone when available.

## Non-scope

- Section internals beyond the shell slots.
- Lifecycle header actions.
- Copy-from-event behavior.

## Acceptance Criteria

- Placeholder state is removed.
- Page scaffold renders all four sections and a footer slot.
- Submit path calls `useCreateEvent` and navigates to `/$workspaceSlug/events/$slug` on success.
