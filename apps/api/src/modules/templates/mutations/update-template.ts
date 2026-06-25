import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories, Template } from "@runsheet/database";
import {
  diffTemplateMedia,
  type TemplateDocument,
  updateTemplateInputSchema,
  validateTemplateContent,
} from "@runsheet/validation";
import { mapUniqueViolation } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import {
  recordTemplateMediaAdded,
  recordTemplateMediaRemoved,
  recordTemplateUpdated,
  type TemplateChangeMetadata,
} from "../activity";
import { requireEditableTemplateAccess } from "../helpers/access";
import { validateTemplateMediaReferences } from "../helpers/media";
import { assertTemplateTypeChangeAllowed } from "../helpers/references";
import { assertTemplateNameAvailable } from "../helpers/uniqueness";
import { toTemplateParent } from "../mapper";

type TemplateUpdatePatch = Parameters<Repositories["templates"]["update"]>[1];

const jsonChanged = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);

export const updateTemplateResolver: NonNullable<
  MutationResolvers["updateTemplate"]
> = async (_parent, { templateId, input }, ctx) => {
  requireAuth(ctx);
  const { template } = await requireEditableTemplateAccess(
    ctx,
    templateId,
    "event.templates.manage",
  );
  const parsed = parseInput(updateTemplateInputSchema, input);

  const nextType = parsed.type ?? template.type;
  if (parsed.type !== undefined) {
    await assertTemplateTypeChangeAllowed(ctx.repos, {
      templateId,
      currentType: template.type,
      nextType: parsed.type,
    });
  }

  // Validate content against the resolved type. If only the type changed, the
  // existing content must still be valid for the new type.
  let validatedContent: TemplateDocument | undefined;
  if (parsed.content !== undefined) {
    const result = validateTemplateContent(parsed.content, nextType);
    if (!result.success) {
      throw new ApiError("INVALID_INPUT", result.error.message, {
        path: ["content", ...result.error.path.map(String)],
      });
    }
    validatedContent = result.document;
    await validateTemplateMediaReferences(ctx, {
      content: validatedContent,
      prevContent: template.content,
      workspaceId: template.workspaceId,
      eventId: template.eventId,
    });
  } else if (nextType !== template.type) {
    const result = validateTemplateContent(template.content, nextType);
    if (!result.success) {
      throw new ApiError(
        "INVALID_INPUT",
        `Existing content is not valid for ${nextType}: ${result.error.message}`,
        { path: ["type"] },
      );
    }
  }

  const nextName = parsed.name ?? template.name;
  if (
    (parsed.name !== undefined && parsed.name !== template.name) ||
    (parsed.type !== undefined && parsed.type !== template.type)
  ) {
    await assertTemplateNameAvailable(ctx.repos, {
      eventId: template.eventId,
      type: nextType,
      name: nextName,
      excludeTemplateId: templateId,
    });
  }

  const patch: TemplateUpdatePatch = {};
  const changes: TemplateChangeMetadata = {};
  if (parsed.type !== undefined && parsed.type !== template.type) {
    patch.type = parsed.type;
    changes.type = { from: template.type, to: parsed.type };
  }
  if (parsed.name !== undefined && parsed.name !== template.name) {
    patch.name = parsed.name;
    changes.name = { changed: true };
  }
  if (
    parsed.description !== undefined &&
    parsed.description !== template.description
  ) {
    patch.description = parsed.description;
    changes.description = { changed: true };
  }
  if (
    validatedContent !== undefined &&
    jsonChanged(validatedContent, template.content)
  ) {
    patch.content = validatedContent;
    changes.content = { changed: true };
  }
  if (
    parsed.styleConfiguration !== undefined &&
    jsonChanged(parsed.styleConfiguration, template.styleConfiguration)
  ) {
    patch.styleConfiguration = parsed.styleConfiguration;
    changes.styleConfiguration = { changed: true };
  }

  if (Object.keys(changes).length === 0) {
    return toTemplateParent(template);
  }
  patch.updatedBy = ctx.user.id;

  const mediaDiff =
    patch.content !== undefined
      ? diffTemplateMedia(template.content, patch.content)
      : { added: [], removed: [] };

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await updateTemplate(repos, templateId, patch);
    await recordTemplateUpdated(repos, {
      workspaceId: template.workspaceId,
      eventId: template.eventId,
      actorUserId: ctx.user.id,
      templateId,
      templateName: row.name,
      changes,
    });
    if (mediaDiff.added.length > 0) {
      await recordTemplateMediaAdded(repos, {
        workspaceId: template.workspaceId,
        eventId: template.eventId,
        actorUserId: ctx.user.id,
        templateId,
        templateName: row.name,
        added: mediaDiff.added,
      });
    }
    if (mediaDiff.removed.length > 0) {
      await recordTemplateMediaRemoved(repos, {
        workspaceId: template.workspaceId,
        eventId: template.eventId,
        actorUserId: ctx.user.id,
        templateId,
        templateName: row.name,
        removed: mediaDiff.removed,
      });
    }
    return row;
  });

  return toTemplateParent(updated);
};

const updateTemplate = async (
  repos: Repositories,
  id: string,
  patch: TemplateUpdatePatch,
): Promise<Template> => {
  try {
    return await repos.templates.update(id, patch);
  } catch (err) {
    throw (
      mapUniqueViolation(err, {
        code: "CONFLICT",
        message: "A template with this name already exists for this type",
      }) ?? err
    );
  }
};
