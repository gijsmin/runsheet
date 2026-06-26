import type { MutationResolvers } from "@generated/resolvers";
import { createAttendeeInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeCreated } from "../activity";
import { createWithUniqueAccessKey } from "../helpers/access-key";
import { resolveAttendeeEventDateIds } from "../helpers/attendee-dates";
import { resolveAttendeeCustomFieldValues } from "../helpers/custom-field-values";
import { requireTargetGuestlist } from "../helpers/guestlist";
import { toAttendeeParent } from "../mapper";

/**
 * Creates an internal attendee in a guestlist. Allocates the per-event
 * `display_number` under an advisory lock, defaults `status` to `approved`, and
 * forces `source = internal` (never client-supplied). Required active custom
 * fields on the guestlist must receive a valid value. All writes (attendee row,
 * value rows, activity) commit in one transaction.
 */
export const createAttendeeResolver: NonNullable<
  MutationResolvers["createAttendee"]
> = async (_parent, { eventId, input }, ctx) => {
  requireAuth(ctx);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);

  await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "attendee.create",
  });
  assertEventEditable(event);

  const parsed = parseInput(createAttendeeInputSchema, input);
  const actorUserId = ctx.user.id;

  // The attendee's external access key is allocated by the schema CSPRNG default
  // at insert; retry the whole create on the (≈2^-143) access-key collision so a
  // fresh key is generated, without touching the other writes' semantics.
  const created = await createWithUniqueAccessKey(() =>
    ctx.db.transaction(async ({ repos }) => {
      await repos.attendees.lockEventAttendees(eventId);

      const guestlist = await requireTargetGuestlist(repos, {
        guestlistId: parsed.guestlistId,
        eventId,
        workspaceId: event.workspaceId,
      });

      const { values } = await resolveAttendeeCustomFieldValues({
        repos,
        guestlistId: guestlist.id,
        inputValues: parsed.customFieldValues,
      });

      // Resolve selected event dates before allocating a display number so an
      // invalid selection (e.g. a multi-date event with no dates picked) aborts early.
      const eventDates = await repos.eventDates.listForEvent(eventId);
      const eventDateIds = resolveAttendeeEventDateIds({
        eventDates,
        inputEventDateIds: parsed.eventDateIds,
      });

      const displayNumber =
        await repos.attendees.nextDisplayNumberForEvent(eventId);

      const attendee = await repos.attendees.create({
        workspaceId: event.workspaceId,
        eventId,
        guestlistId: guestlist.id,
        displayNumber,
        name: parsed.name,
        email: parsed.email ?? null,
        source: "internal",
        createdBy: actorUserId,
        updatedBy: actorUserId,
      });

      await repos.attendeeDates.replaceForAttendee({
        workspaceId: event.workspaceId,
        attendeeId: attendee.id,
        eventDateIds,
      });

      for (const value of values) {
        await repos.attendeeCustomFieldValues.upsert({
          workspaceId: event.workspaceId,
          eventId,
          attendeeId: attendee.id,
          customFieldId: value.customFieldId,
          value: value.value,
          createdBy: actorUserId,
          updatedBy: actorUserId,
        });
      }

      await recordAttendeeCreated(repos, {
        workspaceId: event.workspaceId,
        eventId,
        actorUserId,
        attendeeId: attendee.id,
        guestlistId: guestlist.id,
      });

      // Attendees are a soft (over-limit) plan limit, not a hard create block:
      // recompute in-tx so the new count flips the workspace flag when it crosses.
      await recomputeOverLimit(repos, event.workspaceId);

      return attendee;
    }),
  );

  return toAttendeeParent(created);
};
