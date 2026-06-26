import type { Repositories } from "@runsheet/database";
import type { StorageProvider } from "@/core/storage/storage.types";

export type ResolvedMedia = { url: string; expiresAt: string } | null;

type MediaRepos = Pick<Repositories, "files">;

/**
 * Resolves a template-media `file_id` to a derived, time-bounded URL (spec 0037
 * §Rendering Behavior). The kind/event/uploaded/not-deleted gate is **re-checked
 * here at mint time**, so a concurrent delete or foreign-event reference drops
 * the node (returns null) rather than leaking a stale signed URL. Storage keys
 * never escape this function.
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
    file.eventId !== args.eventId
  ) {
    return null;
  }

  try {
    const signed = await storage.createPresignedGetUrl({
      key: file.storageKey,
      expiresIn: storage.downloadTtlSeconds,
    });
    return { url: signed.url, expiresAt: signed.expiresAt.toISOString() };
  } catch {
    return null;
  }
};
