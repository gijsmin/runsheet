import type { Attendee, Repositories } from "@runsheet/database";
import type { AttendeeUpdateActivityMetadata } from "../activity";

type AttendeeCorePatch = Pick<
  Parameters<Repositories["attendees"]["update"]>[1],
  "name" | "email"
>;

type AttendeeUpdateFields = {
  name?: string | undefined;
  email?: string | null | undefined;
  guestlistId?: string | undefined;
  customFieldValues?: readonly unknown[] | undefined;
  eventDateIds?: readonly string[] | undefined;
};

export type AttendeeUpdatePlan = {
  corePatch: AttendeeCorePatch;
  updatedMetadata: AttendeeUpdateActivityMetadata;
  hasCorePatch: boolean;
  wantsMove: boolean;
  wantsValues: boolean;
  wantsDates: boolean;
  hasChanges: boolean;
};

/** Computes an attendee edit from the transaction-locked row. */
export const buildAttendeeUpdatePlan = (
  attendee: Attendee,
  input: AttendeeUpdateFields,
): AttendeeUpdatePlan => {
  const corePatch: AttendeeCorePatch = {};
  const updatedMetadata: AttendeeUpdateActivityMetadata = {};

  if (input.name !== undefined && input.name !== attendee.name) {
    corePatch.name = input.name;
    updatedMetadata.name = {
      old_display_value: attendee.name,
      new_display_value: input.name,
    };
  }
  if (input.email !== undefined && input.email !== attendee.email) {
    corePatch.email = input.email;
    updatedMetadata.email = {
      old_display_value: attendee.email,
      new_display_value: input.email,
    };
  }

  const hasCorePatch = Object.keys(corePatch).length > 0;
  const wantsMove =
    input.guestlistId !== undefined &&
    input.guestlistId !== attendee.guestlistId;
  const wantsValues = input.customFieldValues !== undefined;
  const wantsDates = input.eventDateIds !== undefined;

  return {
    corePatch,
    updatedMetadata,
    hasCorePatch,
    wantsMove,
    wantsValues,
    wantsDates,
    hasChanges: hasCorePatch || wantsMove || wantsValues || wantsDates,
  };
};
