import type { MutationResolvers } from "@generated/resolvers";
import type { Event, Repositories } from "@runsheet/database";
import {
  isReservedEventSlug,
  updateEventInputSchema,
} from "@runsheet/validation";
import { diffFields } from "@/core/activity/changes";
import { mapPostgresError, mapUniqueViolation } from "@/core/db/errors";
import { throwApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { recordEventUpdated } from "../activity";
import { assertEventEditable, assertEventExists } from "../helpers/assertions";
import { buildEventPatch, type EventPatch } from "../helpers/patches";
import { requireEventSettingsWritePermission } from "../helpers/permissions";
import { deriveScheduleState } from "../helpers/schedule-state";
import { assertSupportedTimezone } from "../helpers/timezone";
import { toEventParent } from "../mapper";

type EventUpdatePatch = EventPatch & { slug?: string };

export const updateEventResolver: NonNullable<
  MutationResolvers["updateEvent"]
> = async (_parent, { eventId, input }, ctx) => {
  const current = await ctx.repos.events.findById(eventId);
  assertEventExists(current);

  const access = await requireEventSettingsWritePermission(ctx, {
    workspaceId: current.workspaceId,
    eventId,
    writePermission: "event.update",
  });
  assertEventEditable(current);

  const parsed = parseInput(updateEventInputSchema, input);
  if (parsed.timezone !== undefined) {
    assertSupportedTimezone(parsed.timezone);
  }

  const patch: EventUpdatePatch = buildEventPatch(parsed);

  if (parsed.slug !== undefined && parsed.slug !== current.slug) {
    if (isReservedEventSlug(parsed.slug)) {
      throwApiError("SLUG_RESERVED", "Event slug is reserved", {
        path: ["slug"],
      });
    }
    const taken = await ctx.repos.events.existsByWorkspaceAndSlug({
      workspaceId: current.workspaceId,
      slug: parsed.slug,
      excludeEventId: eventId,
    });
    if (taken) {
      throwApiError("SLUG_TAKEN", "Event slug is already in use", {
        path: ["slug"],
      });
    }
    patch.slug = parsed.slug;
  }

  const changes = diffFields(current, patch);

  if (Object.keys(changes).length === 0) {
    const dates = await ctx.repos.eventDates.listForEvent(eventId);
    return toEventParent(
      current,
      deriveScheduleState({
        status: current.status,
        dates,
      }),
    );
  }

  const result = await ctx.db.transaction(async ({ repos }) => {
    const updated = await updateEventFields(repos, eventId, {
      ...patch,
      updatedBy: access.membership.userId,
    });
    await recordEventUpdated(repos, {
      workspaceId: current.workspaceId,
      actorUserId: access.membership.userId,
      eventId,
      eventName: updated.name,
      changes,
    });
    const dates = await repos.eventDates.listForEvent(eventId);
    return { event: updated, dates };
  });

  return toEventParent(
    result.event,
    deriveScheduleState({
      status: result.event.status,
      dates: result.dates,
    }),
  );
};

/** Writes the patch; maps a slug unique-violation to SLUG_TAKEN as a backstop against a concurrent race. */
const updateEventFields = async (
  repos: Repositories,
  eventId: string,
  patch: EventUpdatePatch & { updatedBy: string },
): Promise<Event> => {
  try {
    return await repos.events.updateFields(eventId, patch);
  } catch (err) {
    throw (
      (patch.slug !== undefined
        ? mapUniqueViolation(err, {
            code: "SLUG_TAKEN",
            message: "Event slug is already in use",
            path: ["slug"],
          })
        : mapPostgresError(err)) ?? err
    );
  }
};
