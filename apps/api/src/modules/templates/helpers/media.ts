import { extractTemplateMediaFileIds } from "@runsheet/validation";
import type { GraphQLContext } from "@/core/graphql/context";
import { loadLinkableFile } from "@/modules/files/helpers/linking";

/**
 * Validates every `template_media` `file_id` embedded in content: each must be
 * an uploaded `template_media` file scoped to the template's event/workspace
 * (`user_id` null). Files already referenced by `prevContent` are treated as
 * idempotent re-links so a co-editor can save without re-uploading. Cross-event,
 * cross-workspace, wrong-kind, and user-scoped references are rejected.
 */
export const validateTemplateMediaReferences = async (
  ctx: GraphQLContext,
  args: {
    content: unknown;
    prevContent?: unknown;
    workspaceId: string;
    eventId: string;
  },
): Promise<void> => {
  const previous = new Set(
    args.prevContent ? extractTemplateMediaFileIds(args.prevContent) : [],
  );
  const next = extractTemplateMediaFileIds(args.content);
  for (const fileId of next) {
    await loadLinkableFile(ctx, {
      fileId,
      kind: "template_media",
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      userId: null,
      ...(previous.has(fileId) ? { currentFileId: fileId } : {}),
    });
  }
};
