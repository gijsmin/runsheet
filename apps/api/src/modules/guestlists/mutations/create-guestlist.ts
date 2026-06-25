import type { MutationResolvers } from "@generated/resolvers";
import type { Guestlist, Repositories } from "@runsheet/database";
import { createGuestlistInputSchema } from "@runsheet/validation";
import { mapUniqueViolation } from "@/core/db/errors";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertPlanLimitAllowed,
  canCreateGuestlist,
  recomputeOverLimit,
} from "@/modules/billing/entitlements";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { assertSelectableBriefingTemplate } from "@/modules/templates/helpers/briefing";
import { recordGuestlistCreated } from "../activity";
import {
  allocateGuestlistCodePrefix,
  allocateGuestlistSlug,
  assertGuestlistUniqueFields,
} from "../helpers/uniqueness";
import { toGuestlistParent } from "../mapper";

export const createGuestlistResolver: NonNullable<
  MutationResolvers["createGuestlist"]
> = async (_parent, { eventId, input }, ctx) => {
  requireAuth(ctx);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);

  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "guestlist.create",
  });
  assertEventEditable(event);

  const parsed = parseInput(createGuestlistInputSchema, input);

  const created = await ctx.db.transaction(async ({ repos }) => {
    await repos.guestlists.lockEventGuestlists(eventId);
    assertPlanLimitAllowed(await canCreateGuestlist(repos, eventId), {
      workspaceId: event.workspaceId,
    });

    const slug =
      parsed.slug ??
      (await allocateGuestlistSlug(repos, { eventId, name: parsed.name }));
    const codePrefix =
      parsed.codePrefix ??
      (await allocateGuestlistCodePrefix(repos, {
        eventId,
        name: parsed.name,
      }));
    await assertGuestlistUniqueFields(repos, {
      eventId,
      name: parsed.name,
      slug,
      codePrefix,
    });
    if (parsed.briefingTemplateId != null) {
      await assertSelectableBriefingTemplate(repos, {
        eventId,
        templateId: parsed.briefingTemplateId,
      });
    }

    const row = await insertGuestlist(repos, {
      workspaceId: event.workspaceId,
      eventId,
      name: parsed.name,
      slug,
      codePrefix,
      description: parsed.description ?? null,
      color: parsed.color ?? null,
      briefingTemplateId: parsed.briefingTemplateId ?? null,
      sortOrder: await repos.guestlists.nextSortOrderForEvent(eventId),
      createdBy: access.membership.userId,
      updatedBy: access.membership.userId,
    });
    await recordGuestlistCreated(repos, {
      workspaceId: event.workspaceId,
      eventId,
      actorUserId: access.membership.userId,
      guestlistId: row.id,
      guestlistName: row.name,
    });
    await recomputeOverLimit(repos, event.workspaceId);
    return row;
  });

  return toGuestlistParent(created);
};

const insertGuestlist = async (
  repos: Repositories,
  input: Parameters<Repositories["guestlists"]["create"]>[0],
): Promise<Guestlist> => {
  try {
    return await repos.guestlists.create(input);
  } catch (err) {
    throw (
      mapUniqueViolation(err, {
        code: "CONFLICT",
        message: "Guestlist already exists",
      }) ?? err
    );
  }
};
