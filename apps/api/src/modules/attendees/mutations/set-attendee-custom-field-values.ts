import type { MutationResolvers } from "@generated/resolvers";
import { setAttendeeCustomFieldValuesInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { requireAttendeeForMutation } from "../helpers/access";
import { applySetCustomFieldValues } from "../helpers/set-values";
import { toAttendeeParent } from "../mapper";

/**
 * Full-replace of an attendee's custom-field values against the ACTIVE custom
 * fields on its CURRENT guestlist (spec 0029 §Validation Rules). Delegates to the
 * shared `applySetCustomFieldValues`, which:
 * - rejects a value for a field outside the current guestlist (`INVALID_INPUT`),
 * - enforces required active fields,
 * - diffs against stored values and upserts/clears, leaving hidden (off-guestlist)
 *   values untouched,
 * - records `attendee.custom_field_value_updated` per CHANGED field (value
 *   contents never enter metadata).
 * The diff + value writes + activity commit in one transaction.
 */
export const setAttendeeCustomFieldValuesResolver: NonNullable<
  MutationResolvers["setAttendeeCustomFieldValues"]
> = async (_parent, { attendeeId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.update",
  });
  assertEventEditable(event);

  const parsed = parseInput(setAttendeeCustomFieldValuesInputSchema, input);

  await ctx.db.transaction(async ({ repos }) => {
    await applySetCustomFieldValues({
      repos,
      attendee,
      workspaceId,
      inputValues: parsed.values,
      actorUserId: ctx.user.id,
    });
  });

  return toAttendeeParent(attendee);
};
