import { z } from "zod";

/** Stable relation-type keys accepted by the API and shown in the dashboard picker. */
export const attendeeRelationTypeKeys = [
  "artist",
  "manager",
  "plus_one",
  "assistant",
  "driver",
  "parent_guardian",
  "group_lead",
  "entourage_member",
  "interpreter",
  "speaker_contact",
  "sponsor_contact",
  "crew_lead",
  "security_contact",
  "press_contact",
  "vip_host",
] as const;

export type AttendeeRelationType = (typeof attendeeRelationTypeKeys)[number];

/**
 * Optional controlled relation type. Blank coerces to `null` (omitted stays
 * `undefined`); free-text labels are intentionally rejected.
 */
export const relationTypeSchema = z
  .string()
  .trim()
  .transform((value, ctx): AttendeeRelationType | null => {
    if (value.length === 0) return null;
    if ((attendeeRelationTypeKeys as readonly string[]).includes(value)) {
      return value as AttendeeRelationType;
    }
    ctx.addIssue({
      code: "custom",
      message: "Invalid relation type",
    });
    return z.NEVER;
  })
  .nullable();

/** Input for `addRelatedAttendee`. The same-event + self-link checks are resolver-side. */
export const addRelatedAttendeeInputSchema = z
  .object({
    relatedAttendeeId: z.uuid(),
    relationType: relationTypeSchema.optional(),
  })
  .strict();

export type AddRelatedAttendeeInput = z.infer<
  typeof addRelatedAttendeeInputSchema
>;
