import type { FileKind } from "@runsheet/database";

/**
 * File kinds whose objects are safe to serve as stable, public, non-expiring URLs
 * from the R2 custom domain. This is a **default-private allow-list**: a kind is
 * public only if it appears here, so any future kind (documents, exports,
 * attachments, anything with personal data) stays private/signed until it is
 * explicitly and deliberately added.
 *
 * The current kinds are all non-sensitive display assets embedded in the
 * editor, briefing pages, and emails — exactly the surfaces that break when a
 * signed URL expires.
 */
const PUBLIC_FILE_KINDS: ReadonlySet<FileKind> = new Set<FileKind>([
  "workspace_logo",
  "event_image",
  "user_avatar",
  "template_media",
]);

/** True when a file kind may be served via a stable public URL. */
export const isPublicFileKind = (kind: FileKind): boolean =>
  PUBLIC_FILE_KINDS.has(kind);
