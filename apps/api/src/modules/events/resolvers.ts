import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { eventFieldResolvers } from "./fields";
import { eventMembershipFieldResolvers } from "./memberships/fields";
import { activateEventResolver } from "./mutations/activate-event";
import { archiveEventResolver } from "./mutations/archive-event";
import { createEventResolver } from "./mutations/create-event";
import { createEventDateResolver } from "./mutations/create-event-date";
import { deleteEventResolver } from "./mutations/delete-event";
import { grantEventMembershipResolver } from "./mutations/grant-event-membership";
import { removeEventDateResolver } from "./mutations/remove-event-date";
import { restoreEventResolver } from "./mutations/restore-event";
import { revokeEventMembershipResolver } from "./mutations/revoke-event-membership";
import { updateEventResolver } from "./mutations/update-event";
import { updateEventDateResolver } from "./mutations/update-event-date";
import { eventResolver } from "./queries/event";
import { eventBySlugResolver } from "./queries/event-by-slug";
import { eventDatesResolver } from "./queries/event-dates";
import { eventMemberOptionsResolver } from "./queries/event-member-options";
import { eventMembershipsResolver } from "./queries/event-memberships";
import { eventRoleOptionsResolver } from "./queries/event-role-options";
import { eventsResolver } from "./queries/events";

type EventQueryKey =
  | "events"
  | "event"
  | "eventBySlug"
  | "eventDates"
  | "eventMemberships"
  | "eventRoleOptions"
  | "eventMemberOptions";

type EventMutationKey =
  | "createEvent"
  | "updateEvent"
  | "activateEvent"
  | "archiveEvent"
  | "restoreEvent"
  | "deleteEvent"
  | "createEventDate"
  | "updateEventDate"
  | "removeEventDate"
  | "grantEventMembership"
  | "revokeEventMembership";

type EventTypeKey = "Event" | "EventMembership";

export const eventQueryResolvers = {
  events: eventsResolver,
  event: eventResolver,
  eventBySlug: eventBySlugResolver,
  eventDates: eventDatesResolver,
  eventMemberships: eventMembershipsResolver,
  eventRoleOptions: eventRoleOptionsResolver,
  eventMemberOptions: eventMemberOptionsResolver,
} satisfies Pick<QueryResolvers, EventQueryKey>;

export const eventMutationResolvers = {
  createEvent: createEventResolver,
  updateEvent: updateEventResolver,
  activateEvent: activateEventResolver,
  archiveEvent: archiveEventResolver,
  restoreEvent: restoreEventResolver,
  deleteEvent: deleteEventResolver,
  createEventDate: createEventDateResolver,
  updateEventDate: updateEventDateResolver,
  removeEventDate: removeEventDateResolver,
  grantEventMembership: grantEventMembershipResolver,
  revokeEventMembership: revokeEventMembershipResolver,
} satisfies Pick<MutationResolvers, EventMutationKey>;

export const eventTypeResolvers = {
  Event: eventFieldResolvers,
  EventMembership: eventMembershipFieldResolvers,
} satisfies Pick<Resolvers, EventTypeKey>;
