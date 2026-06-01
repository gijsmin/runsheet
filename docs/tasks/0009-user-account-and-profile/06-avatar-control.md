# 06. Avatar control

## Goal

Render the avatar control at the top of the Profile tab, integrating
the existing 0004 file flow for attach / replace / unlink. Match the
design's "Upload new" / "Remove" copy and the helper text that
reflects only enforced backend constraints.

## Context

[Spec 0009 §UI Notes — Profile tab content](../../specs/0009-user-account-and-profile.md)
calls for a ~96px avatar with an initials fallback, an "Upload new"
button (file picker), a "Remove" button (visible only when an avatar
exists), and a neutral confirm dialog for removal.

The 0004 flow lives at:

- `apps/dashboard/src/modules/files/api/use-file-upload.ts` (verified
  to exist at this path).
- The `setUserAvatar(fileId: ID): User!` mutation (already shipped
  in 0004).

The 0004 backend file upload only enforces MIME (PNG / JPEG / WebP),
magic-byte detection, file name length, and size (`FILE_MAX_BYTES`,
currently **5 MB** per `apps/api/src/app/config.ts`). It does
**not** enforce image dimensions.

## Dependencies

- Task 05 (mounted from the Profile tab).
- 0004 file flow.

## Scope

- Implement
  `apps/dashboard/src/modules/account/components/avatar-control.tsx`:
  - ~96px `EntityAvatar`
    (`packages/ui/src/components/entity-avatar.tsx`) with an
    initials fallback (two letters when both names exist, one
    otherwise — matches the design's "EM" rendering).
  - "Upload new" button (copy keyed by
    `account.profile.avatar.uploadButton`) opens the OS file
    picker; on selection runs the 0004 upload flow
    (`createFileUpload` → presigned PUT → `completeFileUpload`)
    and then `setUserAvatar(fileId)`.
  - "Remove" button (copy keyed by
    `account.profile.avatar.removeButton`), visible only when
    `user.avatar` is set; opens a neutral confirm dialog
    ("Remove your photo? You can upload a new one anytime.") and
    on confirm calls `setUserAvatar(null)`.
  - Helper text (`account.profile.avatar.helper`): "PNG, JPG, or
    WebP. Max 4 MB." See "Open Decisions" below — the design
    specifies 4 MB but the backend permits 5 MB.
  - Loading / error states reuse the 0004 hooks' loading and
    error surfaces.
- Validate file extension client-side (allow PNG, JPEG, WebP)
  before starting the upload; backend re-validates per the 0004
  magic-byte detection.
- On success, refetch `AppBootstrapQuery` (`network-only`) so the
  user-menu chip and dialog identity block render the new avatar.

## Non-scope

- Server-side avatar logic — already in 0004.
- Activity rows — deferred per the spec.
- Image-dimension enforcement (no client-side dimension check;
  helper copy must not promise "200×200 px").

## Open Decisions

- **Avatar helper copy "Max 4 MB" vs backend ceiling "5 MB".** The
  design helper text says "Max 4 MB" but `FILE_MAX_BYTES`
  currently defaults to **5 MB** in
  `apps/api/src/app/config.ts`. The implementer should pick one of:
  - (a) Keep the design copy "Max 4 MB" as a conservative
    recommendation and accept that uploads up to 5 MB will succeed
    despite the helper. Least friction; matches the design.
  - (b) Update the helper to "Max 5 MB" to match the real
    ceiling. Honest to backend; diverges from the design copy by
    one number.
  - (c) Tighten `FILE_MAX_BYTES` to 4 MB in config so the helper
    matches reality. Touches API config; requires confirming no
    other surface depends on the 5 MB ceiling.
  The default recommendation is (a) (match design copy); (b) is
  a safe alternative if "honest copy" is preferred. Document the
  choice in the PR description.

## Implementation Notes

- Reuse the existing workspace logo control
  (`apps/dashboard/src/modules/workspaces/settings/components/workspace-logo-control.tsx`)
  as a structural reference, but do not extract a shared
  abstraction yet (local-before-shared).
- The remove-confirm dialog uses the `Dialog` primitive from
  `@runsheet/ui/components/ui/dialog`.
- Focus management: after confirm or cancel, return focus to the
  triggering button.

## Likely Files / Modules

- `apps/dashboard/src/modules/account/components/avatar-control.tsx`
  (new).
- `apps/dashboard/src/modules/account/components/remove-avatar-confirm-dialog.tsx`
  (new).

## Acceptance Criteria

- Attach: selecting a valid image uploads via the 0004 flow and
  the new avatar renders immediately in the dialog and the user-
  menu chip.
- Replace: selecting a different valid image replaces the linked
  file and the new avatar renders.
- Remove: the confirm dialog opens; confirming clears
  `users.avatar_file_id` and the avatar falls back to initials.
- Cancelling the dialog or pressing Escape closes it without
  firing the mutation.
- Invalid extensions are rejected client-side before upload
  starts; backend rejection on magic-byte mismatch surfaces as a
  destructive toast keyed under
  `account.errors.avatarUploadFailed`.
- Helper text reflects only enforced constraints (no "200×200 px"
  claim).

## Test Expectations

- Pure-helper Vitest test for the client-side extension validator
  (if a helper is extracted into `lib/`).
- All interactive behavior is verified manually via the preview
  workflow.

## Permission / Security Notes

- The mutation is caller-scoped; the backend re-checks via 0004's
  guards.
- Never log file storage keys, signed URLs, or magic-byte
  payloads in the dashboard.

## Activity Logging Notes

- N/A in the dashboard. The 0004 flow also defers user-avatar
  activity per its decisions.

## Handoff Notes

- Task 09 covers the i18n keys and accessibility polish.
