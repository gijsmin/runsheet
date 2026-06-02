import type { CreateEventInput } from "@runsheet/validation";

export type EventCreateFields = {
  workspaceId: string;
  name: string;
  description: string | null;
  location: string | null;
  timezone: string;
  status: "draft";
  createdBy: string;
  updatedBy: string;
};

export type CreateEventSetupDates = CreateEventInput["dates"];
export type CreateEventSetupGuestlists = CreateEventInput["guestlists"];
export type CreateEventSetupItems = NonNullable<CreateEventInput["items"]>;
