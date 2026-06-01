# 00. Spec and domain alignment

## Goal

Make 0004 safe to implement by resolving conflicts between the active spec,
domain docs, activity docs, and current repository conventions before code
changes begin.

## Implementation Notes

- Treat code as source of truth for implemented behavior.
- Treat `docs/product/*` and `docs/domains/*` as product intent, but update
  them where 0004 intentionally changes implementation direction.
- Keep 0004 narrow: private user avatars, workspace logos, and event images.
- Do not pull template media, downloadable item files, public/CDN delivery,
  variants, previews, quotas, billing, bulk upload, or virus scanning
  implementation into this workstream.
- User-avatar generic activity is deferred because `activity_log.workspace_id`
  is currently non-null.

## Likely Files Touched

- `docs/specs/0004-files-and-media.md`
- `docs/domains/files.md`
- `docs/domains/activity.md`
- `docs/product/mvp.md` if MVP file scope wording needs clarification
- `docs/tasks/0004-files-and-media/*.md`

## Acceptance Criteria

- `docs/domains/files.md` no longer says MVP uploads are server-mediated.
- `docs/domains/activity.md` marks `file.restored` as future-only or removes it
  from the MVP catalog.
- 0004 task files agree on:
  - event image input shape: `eventId` only; workspace is derived from event
  - no browser-set `Content-Length`
  - current permission helpers
  - folder-scoped module filenames
  - avatar activity deferral
  - dashboard scope that avoids top-level `App.tsx` upload UI
- Specs 0001 and 0002 are clearly marked completed/historical.

## Test Requirements

No code tests. Verify with `rg` that stale direct contradictions are gone.

## Dependencies

None. This must happen before tasks 01-07.
