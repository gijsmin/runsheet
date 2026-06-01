import { and, asc, eq, inArray } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type AttendeeCustomFieldValue,
  type AttendeeCustomFieldValueData,
  attendeeCustomFieldValues,
  type NewAttendeeCustomFieldValue,
} from "../schema";
import type { DbClient } from "../types";

export type UpsertAttendeeCustomFieldValueInput = Pick<
  NewAttendeeCustomFieldValue,
  "workspaceId" | "eventId" | "attendeeId" | "customFieldId"
> & {
  value: AttendeeCustomFieldValueData;
} & Partial<
    Pick<NewAttendeeCustomFieldValue, "createdByUserId" | "updatedByUserId">
  >;

export type AttendeeCustomFieldValuesRepository = ReturnType<
  typeof createAttendeeCustomFieldValuesRepository
>;

/** Repository factory for the `attendee_custom_field_values` table. */
export const createAttendeeCustomFieldValuesRepository = (db: DbClient) => ({
  /** Lists custom-field values keyed by attendee id for request-scoped batching. */
  listByAttendeeIds: (args: {
    attendeeIds: readonly string[];
  }): Promise<AttendeeCustomFieldValue[]> => {
    if (args.attendeeIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(attendeeCustomFieldValues)
      .where(
        inArray(attendeeCustomFieldValues.attendeeId, [...args.attendeeIds]),
      )
      .orderBy(
        asc(attendeeCustomFieldValues.attendeeId),
        asc(attendeeCustomFieldValues.customFieldId),
      );
  },

  /** Inserts or updates the single value row for (attendee, custom field). */
  upsert: (
    input: UpsertAttendeeCustomFieldValueInput,
  ): Promise<AttendeeCustomFieldValue> =>
    db
      .insert(attendeeCustomFieldValues)
      .values(input)
      .onConflictDoUpdate({
        target: [
          attendeeCustomFieldValues.attendeeId,
          attendeeCustomFieldValues.customFieldId,
        ],
        set: {
          value: input.value,
          updatedAt: new Date(),
          ...(input.updatedByUserId !== undefined
            ? { updatedByUserId: input.updatedByUserId }
            : {}),
        },
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendeeCustomFieldValues",
            "upsert",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Deletes the value rows for the given custom fields on one attendee; returns deleted ids. */
  deleteByAttendeeAndFields: (args: {
    attendeeId: string;
    customFieldIds: readonly string[];
  }): Promise<string[]> => {
    if (args.customFieldIds.length === 0) return Promise.resolve([]);
    return db
      .delete(attendeeCustomFieldValues)
      .where(
        and(
          eq(attendeeCustomFieldValues.attendeeId, args.attendeeId),
          inArray(attendeeCustomFieldValues.customFieldId, [
            ...args.customFieldIds,
          ]),
        ),
      )
      .returning({ id: attendeeCustomFieldValues.id })
      .then((rows) => rows.map((row) => row.id));
  },
});
