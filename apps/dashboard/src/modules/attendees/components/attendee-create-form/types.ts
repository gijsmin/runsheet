import type { FieldValueErrors } from "@/modules/attendees/lib/attendee-form-model";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";

export type GuestlistWithFields = Pick<
  GuestlistRecord,
  "id" | "name" | "customFields"
>;

export type CreateAttendeeResult = {
  displayId: string;
  guestlist: { slug: string };
};

export type CreateAttendeeFieldErrors = FieldValueErrors;
