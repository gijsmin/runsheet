# 05. Profile tab content (avatar, name fields, email row)

## Goal

Render the Profile tab inside the dialog's right pane: avatar
control (task 06) at the top, first/last name inputs with autosave
on blur or Enter, and a read-only email field. On `updateMe`
success, refetch `AppBootstrapQuery` (`network-only`) so the user-
menu chip reflects the new name.

## Context

[Spec 0009 §UI Notes — Profile tab content](../../specs/0009-user-account-and-profile.md)
specifies the layout: avatar row with helper text, first/last name
in a two-column row (desktop) / stacked (mobile), and a read-only
email row beneath. No Save button. Autosave commits on blur or
Enter when the trimmed value differs.

The viewer comes from `AppBootstrapQuery` via `UserFieldsFragment`;
no new query document was added (task 02).

The autosave pattern follows the workspace identity form
(`apps/dashboard/src/modules/workspaces/settings/hooks/use-workspace-settings-form.ts`).

## Dependencies

- Task 02 (the `useUpdateMe` hook).
- Task 04 (the dialog shell mounts this tab when
  `account === "profile"`).
- Task 06 contributes the `<AvatarControl />` component imported
  here.

## Scope

- Implement
  `apps/dashboard/src/modules/account/components/profile-tab.tsx`
  composing:
  - `<AvatarControl />` (task 06) at the top of the tab content.
  - `<NameFields />` — first name + last name inputs. Use
    `react-hook-form` with `@hookform/resolvers/zod` and the
    `updateMeInputSchema` from `@runsheet/validation` (task 01).
    Two-column row on desktop, stacked on mobile.
  - `<EmailField />` — read-only `Input` with label keyed by
    `account.profile.email.label` ("Email address"). The field
    uses the HTML `readOnly` attribute (not `disabled`) so it
    stays focusable and copyable. No badge, no helper, no copy
    button.
  - `<LanguageField />` — `Select` primitive bound to the
    `Language` GraphQL enum. Only `EN` (English) ships in MVP.
    Autosaves on change via `commitField("language")`.
  - `<TimezoneField />` — `Combobox` primitive populated from
    `Intl.supportedValuesOf("timeZone")` with a small fallback
    list for older runtimes. Type-ahead search. Selection
    autosaves; the Combobox's clear affordance writes `null`.
- Autosave behaviour:
  - Commit a field on blur or Enter when the trimmed value
    differs from the saved value.
  - Coerce whitespace-only inputs to null in the payload.
  - Disable the field briefly while the mutation is in flight;
    restore on success or failure.
  - On success, call `refetchAppBootstrap({ requestPolicy: "network-only" })`
    so the user-menu chip and identity block in the dialog reflect
    the new name immediately.
- Error handling:
  - Field validation errors render inline beneath the input.
  - Unknown errors render a destructive toast keyed under
    `account.errors.generic`.
  - Field-specific error codes (e.g. length) render the
    `account.errors.nameTooLong` copy mapped via
    `account-error-map.ts`.
- Co-located pure-helper unit tests:
  - `apps/dashboard/src/modules/account/lib/profile-autosave.ts`
    + `.test.ts` — `shouldAutosave(savedValue, draftValue)` returns
    true only when the trimmed draft differs from the saved value
    and is within length bounds; coerces whitespace-only to null;
    respects the 120-character ceiling.
  - `apps/dashboard/src/modules/account/lib/account-error-map.ts`
    + `.test.ts` — error-code → i18n-key mapping for the toasts /
    inline messages.

## Non-scope

- Avatar attach/replace/unlink implementation — task 06.
- Dialog shell / tab routing — task 04.
- Placeholder tab panels — task 07.
- A sticky save footer — explicitly out per spec.

## Implementation Notes

- Reuse `react-hook-form` + `@hookform/resolvers/zod`, matching the
  workspace settings form pattern.
- Reuse the autosave decision helper pattern from
  `apps/dashboard/src/modules/workspaces/settings/lib/`. Promote
  into a shared `apps/dashboard/src/lib/autosave/` only if both
  surfaces need the same code; otherwise keep two copies for now
  (local-before-shared).
- Use shared UI primitives: `Field`, `FieldError`, `Input`, `Label`
  from `@runsheet/ui/components/ui/`.

## Likely Files / Modules

- `apps/dashboard/src/modules/account/components/profile-tab.tsx`
  (new).
- `apps/dashboard/src/modules/account/components/name-fields.tsx`
  (new).
- `apps/dashboard/src/modules/account/components/email-field.tsx`
  (new).
- `apps/dashboard/src/modules/account/components/language-field.tsx`
  (new).
- `apps/dashboard/src/modules/account/components/timezone-field.tsx`
  (new).
- `apps/dashboard/src/modules/account/lib/timezone-options.ts`
  (new — `getTimezoneOptions()` wrapping `Intl.supportedValuesOf`).
- `apps/dashboard/src/modules/account/lib/profile-autosave.ts` +
  `.test.ts` (new).
- `apps/dashboard/src/modules/account/lib/account-error-map.ts` +
  `.test.ts` (new).

## Acceptance Criteria

- The Profile tab renders the avatar control, both name inputs
  with helper copy describing the 120-character limit, and the
  read-only email field.
- Autosave commits on blur or Enter when the trimmed value
  changes.
- Whitespace-only inputs map to null.
- Validation errors render inline; unknown errors render
  destructive toasts.
- After a successful save, the user-menu chip reflects the new
  name within the same session.
- The email field is read-only, focusable, and copyable; no badge
  or helper is rendered.

## Test Expectations

- Vitest unit tests for the autosave decision helper and the
  error mapper.

## Permission / Security Notes

- Caller-scoped; no permission gating beyond authenticated
  session.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 06 supplies the `AvatarControl` component imported by this
  task.
