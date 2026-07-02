import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories, Template } from "@runsheet/database";
import {
  diffTemplateMedia,
  getTemplateDefinition,
  type TemplateDocument,
  updateTemplateInputSchema,
  validateAgainstTemplateDefinition,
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

  // Type is immutable after creation. The dashboard re-sends the current type on
  // every save (a no-op); supplying a different type is rejected.
  if (parsed.type !== undefined && parsed.type !== template.type) {
    throw new ApiError(
      "INVALID_INPUT",
      "Template type cannot be changed after creation",
      { path: ["type"] },
    );
  }

  // Validate provided content against the template definition (structure +
  // per-type allow-lists + required blocks). When content is omitted, the stored
  // content is NOT revalidated — a metadata-only update of an older template must
  // not fail on a required-block rule introduced after it was created.
  let validatedContent: TemplateDocument | undefined;
  if (parsed.content !== undefined) {
    const result = validateAgainstTemplateDefinition(
      parsed.content,
      template.type,
    );
    if (!result.success) {
      throw new ApiError("INVALID_INPUT", result.error.message, {
        path: result.error.path.map(String),
      });
    }
    validatedContent = result.document;
    await validateTemplateMediaReferences(ctx, {
      content: validatedContent,
      prevContent: template.content,
      workspaceId: template.workspaceId,
      eventId: template.eventId,
    });
  }

  // Subject: email types require a non-empty subject *when it is provided* (it
  // may be omitted to leave the stored value unchanged); non-email types
  // normalize any provided subject to null. Omitting subject never fails an
  // update, so a legacy null-subject email template still takes metadata/content
  // edits. `undefined` means "field omitted" (leave unchanged).
  const supportsSubject = getTemplateDefinition(template.type).supportsSubject;
  let nextSubject: string | null | undefined;
  if (parsed.subject === undefined) {
    nextSubject = undefined;
  } else if (supportsSubject) {
    if (!parsed.subject) {
      throw new ApiError(
        "INVALID_INPUT",
        "An email template subject cannot be empty",
        { path: ["subject"] },
      );
    }
    nextSubject = parsed.subject;
  } else {
    nextSubject = null;
  }

  const nextName = parsed.name ?? template.name;
  if (parsed.name !== undefined && parsed.name !== template.name) {
    await assertTemplateNameAvailable(ctx.repos, {
      eventId: template.eventId,
      type: template.type,
      name: nextName,
      excludeTemplateId: templateId,
    });
  }

  const patch: TemplateUpdatePatch = {};
  const changes: TemplateChangeMetadata = {};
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
  if (nextSubject !== undefined && nextSubject !== template.subject) {
    patch.subject = nextSubject;
    changes.subject = { changed: true };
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
