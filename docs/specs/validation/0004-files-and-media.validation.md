# Validation: 0004 - Files and Media

Source spec: `./docs/specs/0004-files-and-media.md` (declared status: shipped)
Task dir: `./docs/tasks/0004-files-and-media/` (8 tasks)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. files upload/link-delete/complete/resolvers/validation/magic-bytes/storage-key tests.

The file-upload security model is **strong and correct**: server-side storage-key generation (no client key), presigned PUT with size+MIME enforced at *both* presign and complete, magic-byte MIME validation, kind→scope CHECK constraints, `storage_key`/bucket/provider never exposed or logged, signed-URL expiry, and guarded atomic status/link/delete transitions. Findings are Low: a deleteFile authorization-ordering quirk (uploader can't clean up their own pending file on an archived event), a few spec/code naming mismatches, and notable **test gaps** (`setUserAvatar` has zero coverage; visibility matrix + magic-byte fixtures thin). The orphan-cleanup cron is deferred (spec-acknowledged).

## Scope reviewed

`packages/database/src/{schema/files.ts, enums/files.ts, repositories/files.repo.ts}` + migration `0000`; `apps/api/src/core/storage/{storage.types,s3.provider,storage.provider,storage-key,constants}.ts` + `app/config/storage.ts`; `apps/api/src/modules/files/**` (create/complete-file-upload, set-workspace-logo/event-image/user-avatar, delete-file, file query, helpers {validation,visibility,linking,assertions,workspace-status,magic-bytes,storage}, mapper, activity); `workspaces/workspace/fields`, `events/fields`, `users/fields`; `loaders/files.ts`; `file.schema.graphql`; dashboard `use-file-upload.ts` + file fragment; tests.

## Spec/task implementation matrix

17 Implemented, 2 Different, 1 Partial, 1 Missing (deferred cron). Highlights:

| Item | Status | Evidence |
|---|---|---|
| files table (kind/status enums, 18 cols, 7 indexes incl. 2 partial cleanup) + 6 CHECK constraints | Implemented | `schema/files.ts:22-124`; migration `0000:315-338` |
| Linking FKs (logo/image/avatar) ON DELETE SET NULL | Implemented | migration `0000:494,656` |
| FilesRepository factory (+ `markDeletedIfUnreferenced`/`guardUploadedActive` race guards) | Implemented | `files.repo.ts:35-228` |
| Server-side storage-key generation (file.id + nonce, no client input/extension) | Implemented | `storage-key.ts:22-46` |
| `createFileUpload` (auth, kind-Zod, slot authz, pending insert, presigned PUT, mark failed on presign error) | Implemented | `create-file-upload.ts:17-116` |
| `completeFileUpload` (uploader-only, expiry, headObject size/metadata, magic-byte MIME, atomic markUploaded, idempotent) | Implemented | `complete-file-upload.ts:13-140` |
| Linking mutations + cross-user guard + activity | Implemented | `set-workspace-logo/event-image/user-avatar.ts`; `linking.ts:7-41` |
| `file(id)` visibility + Workspace.logo/Event.image/User.avatar resolvers return null when inaccessible | Implemented | `queries/file.ts`; `visibility.ts` |
| `File.url` signed GET, null on not-uploaded/deleted/sign-fail; never logs URL/key | Implemented | `resolvers.ts:43-117` |
| `deleteFile` terminal delete, FILE_STILL_LINKED guard, best-effort storage delete | Implemented | `delete-file.ts:15-101` — but archived-event ordering quirk (CQ-4) |
| File SDL hides storageKey/bucket/provider/scope FKs/uploadedBy; no restoreFile | Implemented | generated schema |
| `users.avatar` text drop precondition | Different | squashed migration — N/A (DIFF-1) |
| Event-image permission = event.update only | Different | requires event.update + **event.settings.manage** (DIFF-2) |
| Dashboard `useFileUpload` state machine + expired-retry | Partial | hook lacks named states + FILE_UPLOAD_EXPIRED retry (DIFF-4) |
| Cleanup cron (orphan pending/failed/deleted) | Missing | deferred (spec Non-Goals) |

## Implementation vs spec differences

- **DIFF-2 — Event-image upload/link/delete requires `event.update` AND `event.settings.manage`** (`requireEventSettingsWritePermission`), vs the spec's "event.update only". *Spec likely outdated* — `event.settings.manage` was introduced by a later events-settings spec (image lives on the settings surface); stricter, not a defect. Update the 0004 Permissions table.
- **DIFF-3 (unclear) — `deleteFile` on pending/failed event-image gates through the event-settings + editable checks before the uploader-only fallback**, so an uploader may be blocked from deleting their *own* pending file if the event is archived or they lack `event.settings.manage`. Spec says uploader can always clean up their own pending/failed file. See CQ-4 / Open Q.
- **DIFF-1 — `users.avatar` drop precondition N/A** (squashed initial migration, no historical text column). *Spec rollout step historical.*
- **DIFF-4 — `useFileUpload` exposes only `{error,fetching,uploadFile}`** (no named state machine / expired-retry). *Both acceptable* — transport sequence correct; add states when a visible upload surface ships.
- **DIFF-5 — `completeFileUpload` doesn't cross-check `head.contentType`** (relies on magic bytes — authoritative). *Both acceptable* — spec step 7 doesn't list contentType; optional defense-in-depth.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-4 (bug, *verified*) — `deleteFile` blocks deleting an event-image file once the parent event is archived** (incl. for the uploader), because the `event_image` branch calls `assertEventEditable` and returns before the uploader fallback. The spec never lists archived-event as a delete blocker. **Rec:** allow deleteFile on uploaded/pending event images when the event is archived (the file is being removed, not edited); reserve `assertEventEditable` for `setEventImage` link/unlink. Small change.
- **CQ-2 (error-handling) — `loadLinkableFile` throws FORBIDDEN for scope mismatch** where the spec says INVALID_INPUT (`linking.ts:28-36`). FORBIDDEN is arguably better anti-enumeration. **Rec:** prefer updating the spec to FORBIDDEN. Small change.
- **CQ-3 (architecture) — `putObject` is on the production `StorageProvider` interface** despite the spec saying it's intentionally MVP-omitted (`storage.types.ts:92`; `s3.provider.ts:133-143`). **Rec:** remove from the prod interface (confine to the test stub) or update the spec; confirm no resolver path invokes it. Small change.
- **CQ-1 (error-handling) — Test storage stub `getObjectStream` returns an empty buffer for a missing key** instead of throwing `StorageObjectNotFoundError` like S3, masking divergent error paths. **Rec:** make the stub throw. Small change.
- **CQ-5 (architecture) — `FileParent` mapper carries internal fields** (storageKey/bucket/uploadedBy/scope FKs) through the resolver layer (needed by `File.url` signing; not SDL-selectable). **Rec:** acceptable; optionally add a serialization guard that `File` never emits `storageKey`. Small change.

## Test coverage findings

- **Existing (strong):** upload/link-delete/complete integration, validation, magic-bytes, storage-key, assertions tests; NOT_FOUND-for-stranger anti-enumeration.
- **Missing (spec Test Plan / tasks 05/07):** **`setUserAvatar` has zero coverage** (link/replace/unlink, cross-user `user_avatar` rejection, no-generic-activity) — one of the three core slots untested; `visibility.test.ts` matrix (status × linked? × deleted? × caller); JPEG+WebP allowed + SVG/GIF rejected magic-byte fixtures (only one allowed type covered); concurrent `completeFileUpload` race (one activity, loser idempotent); deleteFile-while-pending then complete → FILE_ALREADY_DELETED + no activity; schema-introspection test (File hides internals; no restoreFile); replace-doesn't-delete-previous assertion.
- **Recommended:** all of the above (per the owner directive these are spec-required, not optional).

## Dead code and duplication

- **Unused:** `FilesRepository.markDeleted` (deleteFile uses `markDeletedIfUnreferenced`). **Duplication:** storage TTL/maxBytes constants across provider/stub; `metadataFromHeaders` test helper duplicated.

## Readability, comments, and JSDoc

- `delete-file.ts:77-78` — fix the archived-event delete blocker (CQ-4). `linking.ts:28-36` — reconcile FORBIDDEN vs INVALID_INPUT (CQ-2).

## Security, permissions, and data consistency

All **Low / positive** — this is the strength of 0004:
- **SEC-1 (file-upload):** presigned PUT scoping + server-side key; backend never accepts a client key; completion verifies head.metadata file-id/kind.
- **SEC-2 (validation):** size + MIME enforced at presign AND complete (HeadObject ContentLength == claimed ≤ max; magic-byte MIME in allow-list AND matches claimed).
- **SEC-3 (external-access):** storage_key/bucket/provider/signed URLs never returned, logged, or in activity metadata; tests assert it.
- **SEC-4 (workspace-isolation):** linking enforces workspace/event/user scope + cross-user guard; field resolvers gate by parent view permission or self.
- **SEC-5 (race-condition):** guarded atomic UPDATEs (markUploaded gates on pending+not-deleted with re-read; `guardUploadedActive` serializes link/delete; `markDeletedIfUnreferenced` rejects link-during-delete).
- **SEC-6 (authorization):** completion + pending/failed deletes uploader-only; logo/image creation gated; non-members → NOT_FOUND.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** add **`setUserAvatar` integration coverage** (zero today) + the visibility matrix + JPEG/WebP/SVG/GIF magic-byte fixtures + the two race tests (per Test Plan); resolve **DIFF-3/CQ-4** so an uploader can always delete their own pending/failed file and uploaded event-images stay deletable when archived.
3. **Nice to have:** CQ-2 (scope-mismatch error code), CQ-3 (`putObject` interface), CQ-1 (stub error parity), CQ-5 (serialization guard); add the schema-introspection + replace-doesn't-delete tests.
4. **Spec/documentation updates:** DIFF-2 (event-image now needs `event.settings.manage`), DIFF-1 (squashed migration — drop precondition historical), `File.urlExpiresAt` added, DIFF-3 (clarify deleteFile gate for pending/failed event-images), and note the orphan-cleanup cron remains a deferred operational follow-up.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-2:** Was `event.settings.manage` intentionally introduced (by the events-settings spec) as the gate for event-image management? If yes, update 0004's "event.update only" statement; if no, it's permission creep contradicting 0004's Decision Log.
2. **DIFF-3:** Should an uploader always be able to delete their own pending/failed event-image regardless of event permission/archived state (spec says uploader-only for pending/failed)?
3. **CQ-3:** Is `putObject` meant to stay on the production `StorageProvider` interface, or be test-only until a server-side upload path is planned?
