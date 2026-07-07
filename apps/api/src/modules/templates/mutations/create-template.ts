import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories, Template } from "@runsheet/database";
import {
  createDefaultDocument,
  createTemplateInputSchema,
  extractTemplateMediaFileIds,
  getTemplateDefinition,
  validateAgainstTemplateDefinition,
} from "@runsheet/validation";
import { mapUniqueViolation } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordTemplateCreated, recordTemplateMediaAdded } from "../activity";
import { validateTemplateMediaReferences } from "../helpers/media";
import { assertTemplateNameAvailable } from "../helpers/uniqueness";
import { toTemplateParent } from "../mapper";

export const createTemplateResolver: NonNullable<
  MutationResolvers["createTemplate"]
> = async (_parent, { eventId, input }, ctx) => {
  requireAuth(ctx);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);
  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "event.templates.manage",
  });
  assertEventEditable(event);

  const parsed = parseInput(createTemplateInputSchema, input);
  if (parsed.type === "order_page" || parsed.type === "order_email") {
    throw new ApiError("INVALID_INPUT", "Template type is not supported yet", {
      path: ["type"],
    });
  }
  const definition = getTemplateDefinition(parsed.type);

  // Email types require a non-empty subject; non-email types store null.
  // (templateSubjectSchema trims, so "" / whitespace arrive as "".)
  let subject: string | null = null;
  if (definition.supportsSubject) {
    if (!parsed.subject) {
      throw new ApiError(
        "INVALID_INPUT",
        "An email template requires a subject",
        { path: ["subject"] },
      );
    }
    subject = parsed.subject;
  }

  // Seed the type's default document when no content is supplied, then validate
  // the content that will actually be stored against the template definition
  // (structure + per-type allow-lists + required blocks).
  const content = parsed.content ?? createDefaultDocument(parsed.type);
  const contentResult = validateAgainstTemplateDefinition(content, parsed.type);
  if (!contentResult.success) {
    throw new ApiError("INVALID_INPUT", contentResult.error.message, {
      path: contentResult.error.path.map(String),
    });
  }
  await validateTemplateMediaReferences(ctx, {
    content: contentResult.document,
    workspaceId: event.workspaceId,
    eventId,
  });

  const created = await ctx.db.transaction(async ({ repos }) => {
    await assertTemplateNameAvailable(repos, {
      eventId,
      type: parsed.type,
      name: parsed.name,
    });
    const row = await insertTemplate(repos, {
      workspaceId: event.workspaceId,
      eventId,
      type: parsed.type,
      name: parsed.name,
      description: parsed.description ?? null,
      subject,
      content: contentResult.document,
      styleConfiguration: parsed.styleConfiguration ?? null,
      createdBy: access.membership.userId,
      updatedBy: access.membership.userId,
    });
    await recordTemplateCreated(repos, {
      workspaceId: event.workspaceId,
      eventId,
      actorUserId: access.membership.userId,
      templateId: row.id,
      templateName: row.name,
    });
    const added = extractTemplateMediaFileIds(contentResult.document);
    if (added.length > 0) {
      await recordTemplateMediaAdded(repos, {
        workspaceId: event.workspaceId,
        eventId,
        actorUserId: access.membership.userId,
        templateId: row.id,
        templateName: row.name,
        added,
      });
    }
    return row;
  });

  return toTemplateParent(created);
};

const insertTemplate = async (
  repos: Repositories,
  input: Parameters<Repositories["templates"]["create"]>[0],
): Promise<Template> => {
  try {
    return await repos.templates.create(input);
  } catch (err) {
    throw (
      mapUniqueViolation(err, {
        code: "CONFLICT",
        message: "A template with this name already exists for this type",
      }) ?? err
    );
  }
};
