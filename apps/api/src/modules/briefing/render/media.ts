import type { Repositories } from "@runsheet/database";
import type { StorageProvider } from "@/core/storage/storage.types";
import { isPublicFileKind } from "@/modules/files/helpers/file-visibility";

export type ResolvedMedia = {
  url: string;
  name: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
} | null;

type MediaRepos = Pick<Repositories, "files">;

/**
 * Resolves a template-media `file_id` to a stable, non-expiring public URL
 * (spec 0037 §Rendering Behavior). `template_media` is a public-safe kind, so
 * the editor canvas and rendered emails no longer break the way a signed URL
 * would when it expired. The kind/event/uploaded/not-deleted gate is
 * **re-checked here at mint time**, so a concurrent delete or foreign-event
 * reference drops the node (returns null). Reads are never signed; without a
 * public base URL (local dev) this returns null. Storage keys never escape here.
 */
export const resolveTemplateMedia = async (
  repos: MediaRepos,
  storage: StorageProvider,
  args: { fileId: string; eventId: string },
): Promise<ResolvedMedia> => {
  const file = await repos.files.findById(args.fileId);
  if (
    !file ||
    file.deletedAt !== null ||
    file.status !== "uploaded" ||
    file.kind !== "template_media" ||
    file.eventId !== args.eventId ||
    !isPublicFileKind(file.kind)
  ) {
    return null;
  }

  const url = storage.getPublicUrl(file.storageKey);
  return url
    ? {
        url,
        name: file.name,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
      }
    : null;
};
