# Domain: Files

## Purpose

A file is an uploaded or generated binary asset in Runsheet.

This domain centralizes the file model so that workspace logos, event images, user avatars, template media, and other assets share the same storage, lifecycle, and security rules.

Other records reference a file through a dedicated foreign key (for example `events.image_file_id`, `workspaces.logo_file_id`, `users.avatar_file_id`). Records do not embed file URLs.

## Core Concepts

## File

A file represents one stored binary asset.

Examples in MVP:

- Workspace logo
- Event image
- User avatar
- Template media (images embedded in briefing page, order portal, and order email templates)
- Downloadable assigned item files (PDFs generated lazily on first download)

Future examples:

- Order attachments
- Report exports

A file is identified by an id and resolved through a storage key. URLs are derived from the file record at read time and are never stored on the record that references the file.

## File Ownership Scope

Every file has an ownership scope. A file may be workspace-scoped, event-scoped, or user-scoped depending on its purpose.

- Workspace-scoped file: belongs to a workspace and has no event or user. Used for workspace logos.
- Event-scoped file: belongs to a workspace and an event. Used for event images and template media.
- User-scoped file: belongs to a user, with workspace and event empty. Used for user avatars.

A file must have exactly one valid ownership scope for its kind. The kind determines which scope applies (see File Kind below).

The ownership scope drives access checks, isolation, and lifecycle. It is not just a hint.

## File Kind

A file kind describes the operational role of a file and constrains its ownership scope.

MVP product kinds:

- `workspace_logo` — workspace-scoped
- `event_image` — event-scoped
- `user_avatar` — user-scoped
- `template_media` — event-scoped
- `downloadable_item_file` — event-scoped

Future kinds:

- `order_attachment` — event-scoped or order-scoped, future only
- `report_export` — event-scoped, future only

The kind must match the kind expected by the linking slot. A `workspace_logo` file cannot be referenced as an event image, and the same applies in reverse. Template media files cannot be linked from a record outside the template's event. Downloadable item files cannot be linked from a record outside the assigned item's event.

The initial 0004 implementation slice is narrower than the full MVP product
model: it implements only `workspace_logo`, `event_image`, and `user_avatar`.
`template_media` and `downloadable_item_file` remain MVP product intent but are
implemented by later specs.

## File Storage Key

The storage key is the location of the file in the underlying object storage system. For all current (public-safe) kinds it is a flat, opaque `{fileId}.{extension}` — a high-entropy random UUID plus an extension derived from the validated MIME type. It carries no workspace, event, or user identity; safety comes from the unguessable id and the public/private kind classification, not from path nesting.

The application returns a derived URL when a file should be displayed; it never returns the bare key as its own field. For public-safe kinds the derived URL is the stable public URL (`{S3_PUBLIC_BASE_URL}/{key}`), so the key does appear as that URL's path — by design and safe, because the key is an unguessable UUID in an intentionally public bucket. See [File URLs: Public vs Private](#file-urls-public-vs-private).

## File URLs: Public vs Private

Files are classified **public** or **private** by their kind, using a **default-private allow-list**: a kind is public only if it is explicitly listed. The current kinds — `workspace_logo`, `event_image`, `user_avatar`, `template_media` — are all non-sensitive display assets and are public. Any future kind (documents, exports, attachments, anything containing personal data) is private by default until it is deliberately added to the allow-list.

**Public files** are served as **stable public URLs** from the R2 custom domain — `https://files.runsheet.events/{fileId}.{ext}` in production, `https://files.dev.runsheet.events/{fileId}.{ext}` in dev. These URLs never expire, so the template editor, briefing pages, and email clients can load them at any time. This is the whole reason public-safe assets do not use signed URLs: a signed URL expires and breaks embedded/forwarded images.

**Private files** (future) are never served from the public domain. They live in a separate private bucket and are accessed through a mechanism designed with that feature.

**Signed URLs are used only for uploads** (presigned PUT). There are no signed GET/download URLs anywhere: reads of public files always use the public URL, and private-file reads will be designed separately. When `S3_PUBLIC_BASE_URL` is unset, a public file's URL resolves to null rather than falling back to a signed URL. Local development sets `S3_PUBLIC_BASE_URL` to the loopback S3Proxy bucket URL so previews behave like the public R2 custom domain.

### Security model for public URLs

- **Not revocable per request.** A public URL has no expiry and cannot be individually revoked. Treat it as live until the object is deleted from R2.
- **Anything served from `files.runsheet.events` is public.** Only public-safe assets belong in the public bucket. Never place documents, exports, attachments, or anything containing personal data there.
- **Obscurity is not authorization.** The 122-bit random UUID resists guessing and enumeration, but it is not an access-control boundary — anyone who obtains the URL (a forwarded email, browser history, a proxy log) can fetch the object.
- **No tenant/user/event metadata in URLs.** Keys contain only the opaque file id and extension, so a public URL cannot be used to correlate a tenant's, user's, or event's assets. Operational lookups use the `files` table (indexed by workspace/event/user/kind); the key's id maps back to its row in one query.
- **No bucket listing.** The custom domain serves objects by key (GET) only; it exposes no bucket index.

## File Metadata

A file record carries enough metadata to render, validate, and audit the file:

- Original file name
- MIME type
- Size in bytes
- Width and height (for images, where applicable)
- Alt text (for images, where applicable)
- Uploaded by actor
- Uploaded at

## Linked Records

Other records reference a file through dedicated foreign keys.

MVP references:

- `events.image_file_id` → `files.id` (kind `event_image`, file's `workspace_id` and `event_id` match the event)
- `workspaces.logo_file_id` → `files.id` (kind `workspace_logo`, file's `workspace_id` matches the workspace, file's `event_id` and `user_id` are null)
- `users.avatar_file_id` → `files.id` (kind `user_avatar`, file's `user_id` matches the user)
- `assigned_items.download_file_id` → `files.id` (kind `downloadable_item_file`, file's `workspace_id` and `event_id` match the assigned item's event)
- Template media is referenced from inside template content (the typed `TemplateDocument`) through file id references. The referenced file must have kind `template_media` and belong to the same event as the template. See [Templates domain](templates.md).

Records do not store file URLs, MIME types, or storage keys. They store only the file id and look up the rest through the file record.

## Template Media

Template media is the set of uploaded files referenced from inside template content.

Briefing page, order portal, and order email templates may include uploaded media. Template content stores file id references rather than permanent URLs. Rendering resolves each file id to a derived URL appropriate for the surface (briefing page, portal, email).

Template media files are event-scoped: they have `workspace_id` and `event_id` matching the template's event. A template cannot reference media files from another event or workspace.

Email rendering uses the same stable public URLs for inline images, so they survive being loaded, proxied, or re-fetched by email clients long after send (a signed/expiring URL would break). The template still references files by id; the renderer resolves each id to its public URL.

## Ownership and Boundaries

## Workspace-Scoped Files

Workspace-scoped files satisfy:

- `workspace_id` is required.
- `event_id` is null.
- `user_id` is null.

Used for `workspace_logo`. Visible to users who can view the workspace and to surfaces that intentionally expose the workspace logo (for example login or workspace settings).

## Event-Scoped Files

Event-scoped files satisfy:

- `workspace_id` is required and matches the event's workspace.
- `event_id` is required and references an event in that workspace.
- `user_id` is null.

Used for `event_image`, `template_media`, and `downloadable_item_file`. Visible to users who can view the event, and to external surfaces (order portals, briefing pages, order emails) when the rendered content exposes them. Downloadable item files are additionally exposed through portal and briefing download flows scoped to the attendee and assigned item.

## User-Scoped Files

User-scoped files satisfy:

- `user_id` is required.
- `workspace_id` is null (or, if a workspace is recorded for accounting reasons, it does not gate access).
- `event_id` is null.

Used for `user_avatar`. The user can upload and replace their own avatar regardless of workspace context.

User avatar visibility follows user and profile visibility rules, not workspace event access. A user's avatar can be shown anywhere the user appears (workspace member lists they belong to, activity feeds, attendee detail where the actor is the user).

## Portal Boundary

Portal users do not upload files in MVP. Order file uploads are not part of MVP.

When portal uploads are introduced later, they must be scoped through the order's portal token and recorded with the partner contact actor. The MVP file model does not include `order_attachment` as a kind.

## Linking Boundary

A linking record can only reference a file that satisfies the slot's rules:

- Same workspace where the linking record is workspace-scoped or event-scoped.
- Same event where the slot is event-scoped (event image, template media, future event-scoped kinds).
- Same user where the slot is user-scoped (user avatar).
- Matching `kind` for the slot.

## Lifecycle

## Upload

A file is uploaded by an authorized actor through an API-created upload session.
For the 0004 implementation slice, uploads use direct-to-object-storage
presigned PUT URLs: the API validates permission, file kind, file size, MIME
type, and ownership scope, creates a pending file row, returns a short-lived PUT
URL, and validates the uploaded object after the browser PUT completes. The API
does not proxy binary payloads.

Required initial data:

- File kind
- Original file name
- Binary content
- The ownership scope appropriate to the kind: workspace, event, or user

Optional data:

- Alt text (for image files)

MVP upload pipeline rules:

- No image resizing or optimization on upload. The original file is stored.
- No virus scanning in the 0004 implementation slice. No scan status field is stored.
- Template media is stored as one canonical file when that later spec ships. Multiple sizes or variants are future.
- No checksum is stored for deduplication in MVP.

## Link

A linking record (event, workspace, user, template) sets its foreign key to the file id once the upload completes and validation passes. Templates link media inside their template content (the typed `TemplateDocument`).

## Replace

A linking record replaces its file by uploading a new file and updating its foreign key. The previous file may be deleted as a follow-up step or by a background cleanup process.

## Unlink

A linking record clears its foreign key (or removes the media node from the template content) to remove the linked file. The file itself may be retained, deleted, or hard-deleted depending on cleanup rules.

## Delete

Files are not hard-deleted in normal product usage if they are still referenced or have audit value. Deletion clears the file from active lookups but keeps the record for cleanup, audit, or recovery.

## Hard Delete

Hard deletion is administrative and reserved for cleanup of deleted, unreferenced files. It removes the binary from storage and the metadata row.

## Invariants

- Every file has exactly one valid ownership scope for its kind.
- Workspace-scoped files have `workspace_id` set, `event_id` null, `user_id` null.
- Event-scoped files have `workspace_id` set, `event_id` set, `user_id` null. The event must belong to the workspace.
- User-scoped files have `user_id` set, `event_id` null. Workspace constraints do not gate access for user-scoped files.
- A file's `kind` must match its ownership scope and the kind expected by the linking slot.
- A file is identified by id; clients receive a derived URL (for public-safe kinds, the stable public URL whose path is the opaque `{fileId}.{ext}` key), never a separate raw-key field.
- Linking records reference a file through a dedicated foreign key (`image_file_id`, `logo_file_id`, `avatar_file_id`). Records do not embed file URLs, MIME types, or storage keys.
- Template content (the typed `TemplateDocument`) stores file id references for media, never permanent URLs.
- Template media files must belong to the same event as the template.
- A linking record cannot reference a file from another workspace, another event (where event scope applies), or another user (where user scope applies).
- Storage keys must not be exposed to unauthorized actors.
- Files referenced by active records should not be hard-deleted.
- Replacing a linked file should not orphan storage permanently; cleanup should reach deleted unreferenced files.
- User avatar files do not require workspace membership and are not workspace-owned.
- Order file uploads are not part of MVP.

## Permissions

File operations are typically authorized through the linking record's permission. In 0004, uploading an event image rides on `event.update`; uploading a workspace logo rides on `workspace.update`; uploading a user avatar rides on the user's own session permission to manage their account. Template media later rides on the permission selected by the templates spec.

## Suggested File Permissions

- file.upload
- file.replace
- file.unlink
- file.delete
- file.restore
- file.hard_delete

In practice, dedicated file permissions apply mainly when running administrative cleanup or when uploading a file before linking it. Day-to-day uploads ride on the linking record's permission.

## Access Rules

A user can upload a file if:

- The user is authenticated.
- The user has the relevant action permission on the linking record:
  - Workspace logo: `workspace.update` or equivalent on the active workspace.
  - Event image: `event.update` on the event, plus event access.
  - Template media: `event.templates.manage` on the template's event, plus event access.
  - User avatar: the user is uploading their own avatar (no workspace check required).

A user can read a file if:

- They can view the linking record according to its own access rules.
- For workspace logos: they can view the workspace, or the surface (login, workspace switcher) intentionally exposes the logo.
- For event images and template media: they can view the event, or the rendered surface (order portal, briefing page, order email) intentionally exposes the file.
- For user avatars: standard user/profile visibility applies. A user's avatar may be shown in workspace member lists for workspaces they belong to, in activity feeds where they are the actor, and in attendee detail where the user is the actor.

A portal user cannot upload files in MVP. A portal user can read files exposed by the linking surface (for example an event image rendered in the order portal or template media inside an order portal template) only when the linking record allows it.

## Data Model Notes

## File Record

MVP fields (`packages/database/src/schema/files.ts`):

- Id
- Workspace id (nullable; null for user-scoped avatars)
- Event id (nullable)
- User id (nullable; set for user-scoped avatars)
- Kind (`files_kind` enum)
- Status (`files_status` enum: `pending` | `uploaded` | `failed`)
- Storage provider (e.g. `s3`)
- Bucket
- Storage key (server-side only)
- Original file name
- Mime type
- Size bytes
- Uploaded by user id (nullable)
- Upload expires at (not null; set on every row so abandoned uploads can be reaped while they are still `pending`)
- Completed at (nullable; set on the `pending` → `uploaded` transition)
- Deleted at (nullable; soft-delete marker for the row)
- Storage deleted at (nullable; tracks when the underlying object was removed from blob storage, independent of the row's `deleted_at`)
- Created at
- Updated at

Future fields:

- Width (image metadata)
- Height (image metadata)
- Alt text (accessibility caption)

`workspace_id`, `event_id`, and `user_id` together describe the ownership scope:

- For `workspace_logo`: `workspace_id` set, `event_id` null, `user_id` null.
- For `event_image` and `template_media`: `workspace_id` set, `event_id` set (matching the workspace), `user_id` null.
- For `user_avatar`: `user_id` set, `event_id` null. Workspace constraints do not gate access.

MVP supported kinds (`files_kind` enum): `workspace_logo`, `event_image`, `user_avatar`. Future kinds reserved for later specs: `template_media`, `downloadable_item_file`.

File status flow: a row is created in `pending` when the upload is initialized. On a successful `completeFileUpload` it transitions to `uploaded` and `completed_at` is set. Failed uploads transition to `failed`. Pending rows beyond `upload_expires_at` may be reaped administratively.

`storage_key` is the location of the file in the underlying storage system and is server-side only.

`original_file_name`, `mime_type`, and `size_bytes` are stored for display, audit, and validation.

`width` and `height` apply to image files and are useful for layout-aware rendering.

`alt_text` is optional and used for accessibility on image files.

For the 0004 implementation slice, `uploaded_by` is a nullable FK to `users.id`.
Portal/system upload actor discriminators are deferred until portal or system
uploads exist.

There is no `image_url`, `logo_url`, or `avatar_url` field on the file record or on linking records. URLs are derived at read time.

## Linking Record References

The following MVP records reference files:

- `events.image_file_id` → `files.id`
- `workspaces.logo_file_id` → `files.id`
- `users.avatar_file_id` → `files.id`
- Template content references template media files via file id references (see [Templates domain](templates.md)).

Each linking record stores only the foreign key. Display URL, MIME type, dimensions, and alt text are looked up from the file record.

When `events.image_file_id` is set, the referenced file must satisfy:

- `files.kind = "event_image"`
- `files.workspace_id = events.workspace_id`
- `files.event_id = events.id`
- `files.user_id` is null

When `workspaces.logo_file_id` is set, the referenced file must satisfy:

- `files.kind = "workspace_logo"`
- `files.workspace_id = workspaces.id`
- `files.event_id` is null
- `files.user_id` is null

When `users.avatar_file_id` is set, the referenced file must satisfy:

- `files.kind = "user_avatar"`
- `files.user_id = users.id`
- `files.event_id` is null

When `assigned_items.download_file_id` is set, the referenced file must satisfy:

- `files.kind = "downloadable_item_file"`
- `files.workspace_id = assigned_items.workspace_id`
- `files.event_id = assigned_items.event_id`
- `files.user_id` is null

When a media node inside a template's content references a media file, the referenced file must satisfy:

- `files.kind = "template_media"`
- `files.workspace_id = templates.workspace_id`
- `files.event_id = templates.event_id`
- `files.user_id` is null

## Important Behaviors

## Uploading a File

When uploading a file:

- The actor must be authorized for the linking record's action permission (or have file upload permission for administrative cases).
- The file kind must be valid for the upload target.
- The ownership scope must match the kind:
  - Workspace logo: workspace must be the active workspace.
  - Event image: event must belong to the workspace and the actor must have event access.
  - Template media: template's event must be accessible and the actor must have template management permission.
  - User avatar: actor is uploading their own avatar.
- File size and MIME type must be validated against MVP-supported types.
- The binary should be stored in the underlying storage system and the file record should be created with the resolved storage key.
- For images, width and height should be captured.
- Activity should be recorded for workspace/event-scoped files. Generic
  user-avatar file activity is deferred until workspace-less activity is
  designed.

## Linking a File

When a record links to a file:

- The file's ownership scope must satisfy the slot's rules.
- The file's `kind` must match the slot's expected kind.
- The linking record updates its foreign key, or the template's content (the typed `TemplateDocument`) adds a node referencing the file id.
- Activity should be recorded on the linking record.

## Replacing a Linked File

When replacing a linked file:

- The actor must have permission to update the linking record.
- A new file is uploaded as described above.
- The linking record's foreign key (or the corresponding media node in the template content) is updated to the new file id.
- The previous file may be deleted as a follow-up step.

## Unlinking a File

When unlinking a file:

- The actor must have permission to update the linking record.
- The linking record's foreign key is set to null, or the corresponding media node is removed from the template content.
- The file itself may be retained, deleted, or hard-deleted depending on cleanup rules.

## Deleting a File

When soft-deleting a file:

- The actor must have the linking slot's update permission or be allowed by the
  file-specific uploader/self rule defined by the active spec.
- The file should not be referenced by any active record, or the cleanup step must clear those references first.
- The file row remains for audit; the storage binary may remain or be moved to cold storage.

## Hard Deleting a File

Hard deletion is administrative and not part of normal product flows. It is reserved for cleanup processes and removes both the storage binary and the metadata row.

## Resolving a File for Display

When the application returns a file to a client:

- For public-safe kinds the application returns the stable public URL (`{S3_PUBLIC_BASE_URL}/{key}`); it never mints a signed GET URL. Visibility is decided by file kind (default-private allow-list), not by the caller.
- Whether a URL is returned at all is still gated: only `uploaded`, non-deleted files resolve to a URL, and template media re-checks kind/event scope at mint time. But once a public-safe asset is exposed, its URL is public and non-revocable — see [File URLs: Public vs Private](#file-urls-public-vs-private).
- Private/sensitive kinds (future) are not served from the public domain.

## Security Rules

- Never expose storage keys for private/sensitive kinds. For public-safe kinds the key is the public URL path by design (an opaque `{fileId}.{ext}`), so it carries no tenant/user/event metadata.
- Never store raw URLs on linking records or inside template content; store file ids and derive URLs at read time.
- Never put private/sensitive files in the public bucket — anything served from `files.<domain>` is public and non-revocable. Signed URLs are used only for uploads.
- Never let an event image reference a file whose kind is not `event_image`.
- Never let a workspace logo reference a file whose kind is not `workspace_logo`.
- Never let a user avatar reference a file whose kind is not `user_avatar`.
- Never let template media reference files from another workspace or another event.
- Never let an assigned item download reference a file whose kind is not `downloadable_item_file` or whose event is not the assigned item's event.
- Never accept user-controlled storage keys; generate keys server-side.
- Never let portal users upload files in MVP.
- File operations should be auditable.

## Activity Log

Suggested activity log entries:

- file.uploaded
- file.linked
- file.replaced
- file.unlinked
- file.deleted
- file.restored (future only; 0004 has no restore mutation)
- file.downloaded (where useful, for example downloadable item files in the future)

Activity for the 0004 slice is recorded only when a workspace scope exists.
User-avatar file activity is deferred because the current activity table
requires `workspace_id`.

Activity should include:

- Actor
- Workspace (where applicable)
- Event (where applicable)
- User (where the file is user-scoped)
- File id
- Linking record id where applicable
- Action type
- Timestamp
- Relevant metadata

Activity must not include raw file URLs, raw storage keys, or any other sensitive payload.

See [Activity domain](activity.md).

## Open Questions

- Decided for 0004: direct-to-storage presigned PUT URLs are the initial upload flow.
- Future: Should image resizing or optimization run on upload?
- Future: Should virus scanning be added, and how should scan status be modeled?
- Future: Should order attachments be added as an `order_attachment` file kind with portal upload support?
- Future: Should report exports be stored as files (kind `report_export`)?
- Future: Should template media support multiple sizes or variants?
- Future: Should checksums be stored for deduplication?
- Future: Should files have configurable retention rules per kind?
