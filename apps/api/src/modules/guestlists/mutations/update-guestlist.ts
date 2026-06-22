import type { MutationResolvers } from "@generated/resolvers";
import type { Guestlist, Repositories } from "@runsheet/database";
import { updateGuestlistInputSchema } from "@runsheet/validation";
import { diffFields } from "@/core/activity/changes";
import { mapUniqueViolation } from "@/core/db/errors";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertSelectableBriefingTemplate } from "@/modules/templates/helpers/briefing";
import { recordGuestlistUpdated } from "../activity";
import { requireEditableGuestlistAccess } from "../helpers/access";
import { assertGuestlistUniqueFields } from "../helpers/uniqueness";
import { toGuestlistParent } from "../mapper";

type GuestlistUpdatePatch = Parameters<Repositories["guestlists"]["update"]>[1];

export const updateGuestlistResolver: NonNullable<
  MutationResolvers["updateGuestlist"]
> = async (_parent, { guestlistId, input }, ctx) => {
  requireAuth(ctx);
  const { guestlist } = await requireEditableGuestlistAccess(
    ctx,
    guestlistId,
    "guestlist.update",
  );
  const parsed = parseInput(updateGuestlistInputSchema, input);

  await assertGuestlistUniqueFields(ctx.repos, {
    eventId: guestlist.eventId,
    ...(parsed.name !== undefined && parsed.name !== guestlist.name
      ? { name: parsed.name }
      : {}),
    ...(parsed.slug !== undefined && parsed.slug !== guestlist.slug
      ? { slug: parsed.slug }
      : {}),
    ...(parsed.codePrefix !== undefined &&
    parsed.codePrefix !== guestlist.codePrefix
      ? { codePrefix: parsed.codePrefix }
      : {}),
    excludeGuestlistId: guestlistId,
  });

  if (parsed.briefingTemplateId != null) {
    await assertSelectableBriefingTemplate(ctx.repos, {
      eventId: guestlist.eventId,
      templateId: parsed.briefingTemplateId,
    });
  }

  const patch: GuestlistUpdatePatch = {};
  if (parsed.name !== undefined) patch.name = parsed.name;
  if (parsed.slug !== undefined) patch.slug = parsed.slug;
  if (parsed.codePrefix !== undefined) patch.codePrefix = parsed.codePrefix;
  if (parsed.description !== undefined) patch.description = parsed.description;
  if (parsed.color !== undefined) patch.color = parsed.color;
  if (parsed.briefingTemplateId !== undefined) {
    patch.briefingTemplateId = parsed.briefingTemplateId;
  }
  patch.updatedBy = ctx.user.id;

  const changes = diffFields(guestlist, patch);
  if (Object.keys(changes).length === 0) {
    return toGuestlistParent(guestlist);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await updateGuestlist(repos, guestlistId, patch);
    await recordGuestlistUpdated(repos, {
      workspaceId: guestlist.workspaceId,
      eventId: guestlist.eventId,
      actorUserId: ctx.user.id,
      guestlistId,
      guestlistName: row.name,
      changes,
    });
    return row;
  });

  return toGuestlistParent(updated);
};

const updateGuestlist = async (
  repos: Repositories,
  id: string,
  patch: GuestlistUpdatePatch,
): Promise<Guestlist> => {
  try {
    return await repos.guestlists.update(id, patch);
  } catch (err) {
    throw (
      mapUniqueViolation(err, {
        code: "CONFLICT",
        message: "Guestlist already exists",
      }) ?? err
    );
  }
};
