import type { Event, EventDate } from "@runsheet/database";
import type {
  UpdateEventDateInput as ParsedUpdateEventDateInput,
  UpdateEventInput as ParsedUpdateEventInput,
} from "@runsheet/validation";

export type EventPatch = Partial<
  Pick<Event, "name" | "description" | "location" | "timezone">
>;

export type EventDatePatch = Partial<
  Pick<EventDate, "startsAt" | "endsAt" | "name" | "isShowDay">
>;

/** Builds the event update patch from a parsed input, dropping undefined keys. */
export const buildEventPatch = (input: ParsedUpdateEventInput): EventPatch => {
  const patch: EventPatch = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.description !== undefined) patch.description = input.description;
  if (input.location !== undefined) patch.location = input.location;
  if (input.timezone !== undefined) patch.timezone = input.timezone;
  return patch;
};

/** Builds the event-date update patch from a parsed input, dropping undefined keys. */
export const buildEventDatePatch = (
  input: ParsedUpdateEventDateInput,
): EventDatePatch => {
  const patch: EventDatePatch = {};
  if (input.startsAt !== undefined) patch.startsAt = input.startsAt;
  if (input.endsAt !== undefined) patch.endsAt = input.endsAt;
  if (input.name !== undefined) patch.name = input.name;
  if (input.isShowDay !== undefined) patch.isShowDay = input.isShowDay;
  return patch;
};
