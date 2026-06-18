import type { MutationResolvers } from "@generated/resolvers";
import {
  createEventInputSchema,
  isReservedEventSlug,
} from "@runsheet/validation";
import { throwApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import {
  assertPlanLimitAllowed,
  canCreateActiveEvent,
  recomputeOverLimit,
} from "@/modules/billing/entitlements";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { recordEventActivated, recordEventCreated } from "../activity";
import { deriveScheduleState } from "../helpers/schedule-state";
import { assertSupportedTimezone } from "../helpers/timezone";
import { toEventParent } from "../mapper";
import { insertEventDraft } from "./create-event/event-draft";
import {
  createInitialEventDates,
  createInitialGuestlists,
  createInitialItems,
} from "./create-event/setup-rows";
import type { EventCreateFields } from "./create-event/types";

/** Creates an active event plus initial setup rows in one transaction. Does not grant the creator an event membership. */
export const createEventResolver: NonNullable<
  MutationResolvers["createEvent"]
> = async (_parent, { workspaceId, input }, ctx) => {
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "event.create",
  );
  const parsed = parseInput(createEventInputSchema, input);
  assertSupportedTimezone(parsed.timezone);

  if (parsed.slug !== undefined && isReservedEventSlug(parsed.slug)) {
    throwApiError("SLUG_RESERVED", "Event slug is reserved", {
      path: ["slug"],
    });
  }

  const created = await ctx.db.transaction(async ({ repos }) => {
    await repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId);
    assertPlanLimitAllowed(await canCreateActiveEvent(repos, workspaceId), {
      workspaceId,
    });

    const createFields: EventCreateFields = {
      workspaceId,
      name: parsed.name,
      description: parsed.description ?? null,
      location: parsed.location ?? null,
      timezone: parsed.timezone,
      status: "draft",
      createdBy: access.membership.userId,
      updatedBy: access.membership.userId,
    };

    const row = await insertEventDraft({
      fields: createFields,
      repos,
      ...(parsed.slug ? { slug: parsed.slug } : {}),
    });

    await recordEventCreated(repos, {
      workspaceId,
      actorUserId: access.membership.userId,
      eventId: row.id,
      eventName: row.name,
    });

    const dates = await createInitialEventDates({
      actorUserId: access.membership.userId,
      dates: parsed.dates,
      eventId: row.id,
      repos,
      workspaceId,
    });

    const guestlists = await createInitialGuestlists({
      actorUserId: access.membership.userId,
      eventId: row.id,
      guestlists: parsed.guestlists,
      repos,
      workspaceId,
    });

    await createInitialItems({
      actorUserId: access.membership.userId,
      dates,
      eventId: row.id,
      guestlists,
      items: parsed.items ?? [],
      repos,
      workspaceId,
    });

    const activated = await repos.events.setStatus({
      id: row.id,
      status: "active",
      archivedAt: null,
      updatedBy: access.membership.userId,
    });
    await recordEventActivated(repos, {
      workspaceId,
      actorUserId: access.membership.userId,
      eventId: activated.id,
      eventName: activated.name,
    });
    await recomputeOverLimit(repos, workspaceId);
    return { event: activated, dates };
  });

  return toEventParent(
    created.event,
    deriveScheduleState({ status: created.event.status, dates: created.dates }),
  );
};
