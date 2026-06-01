import type { EventStatus } from "../../enums";
import type { Event, NewEvent } from "../../schema";

export type EventConnectionScheduleState = "UPCOMING" | "CURRENT" | "PAST";
export type EventConnectionSortField = "DATE" | "UPDATED";
export type EventConnectionSortDirection = "ASC" | "DESC";

export type CreateEventInput = Pick<
  NewEvent,
  "workspaceId" | "name" | "timezone" | "slug"
> &
  Partial<
    Pick<
      NewEvent,
      "description" | "location" | "status" | "createdBy" | "updatedBy"
    >
  >;

export type UpdateEventFieldsInput = Partial<
  Pick<
    NewEvent,
    "name" | "slug" | "description" | "location" | "timezone" | "updatedBy"
  >
>;

export type ListConnectionForWorkspaceArgs = {
  workspaceId: string;
  viewerId: string;
  filter: {
    status?: EventStatus;
    scheduleState?: EventConnectionScheduleState;
    search?: string;
  };
  sort: {
    field: EventConnectionSortField;
    direction: EventConnectionSortDirection;
  };
  first: number;
  after?: string | null;
  now?: Date;
};

export type EventsConnectionPage = {
  rows: Event[];
  cursors: string[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
};
