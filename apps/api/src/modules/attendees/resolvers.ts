import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import {
  assignedItemFieldResolvers,
  attendeeConnectionFieldResolvers,
  attendeeCustomFieldValueFieldResolvers,
  attendeeFieldResolvers,
  attendeeNoteFieldResolvers,
  relatedAttendeeFieldResolvers,
} from "./fields";
import { addAttendeeNoteResolver } from "./mutations/add-attendee-note";
import { addRelatedAttendeeResolver } from "./mutations/add-related-attendee";
import { approveAttendeeResolver } from "./mutations/approve-attendee";
import { assignItemResolver } from "./mutations/assign-item";
import { changeAttendeeGuestlistResolver } from "./mutations/change-attendee-guestlist";
import { createAttendeeResolver } from "./mutations/create-attendee";
import { declineAttendeeResolver } from "./mutations/decline-attendee";
import { deleteAttendeeResolver } from "./mutations/delete-attendee";
import { deleteAttendeeNoteResolver } from "./mutations/delete-attendee-note";
import { removeAssignedItemResolver } from "./mutations/remove-assigned-item";
import { removeRelatedAttendeeResolver } from "./mutations/remove-related-attendee";
import { restoreAttendeeResolver } from "./mutations/restore-attendee";
import { setAttendeeCustomFieldValuesResolver } from "./mutations/set-attendee-custom-field-values";
import { updateAttendeeResolver } from "./mutations/update-attendee";
import { updateAttendeeNoteResolver } from "./mutations/update-attendee-note";
import { attendeeResolver } from "./queries/attendee";
import { attendeeActivityResolver } from "./queries/attendee-activity";
import { attendeeByDisplayNumberResolver } from "./queries/attendee-by-display-number";

type AttendeeQueryKey =
  | "attendee"
  | "attendeeByDisplayNumber"
  | "attendeeActivity";

type AttendeeMutationKey =
  | "createAttendee"
  | "updateAttendee"
  | "approveAttendee"
  | "declineAttendee"
  | "changeAttendeeGuestlist"
  | "deleteAttendee"
  | "restoreAttendee"
  | "setAttendeeCustomFieldValues"
  | "addAttendeeNote"
  | "updateAttendeeNote"
  | "deleteAttendeeNote"
  | "addRelatedAttendee"
  | "removeRelatedAttendee"
  | "assignItem"
  | "removeAssignedItem";

type AttendeeTypeKey =
  | "Attendee"
  | "AttendeeConnection"
  | "AttendeeCustomFieldValue"
  | "AttendeeNote"
  | "RelatedAttendee"
  | "AssignedItem";

export const attendeeQueryResolvers = {
  attendee: attendeeResolver,
  attendeeByDisplayNumber: attendeeByDisplayNumberResolver,
  attendeeActivity: attendeeActivityResolver,
} satisfies Pick<QueryResolvers, AttendeeQueryKey>;

export const attendeeMutationResolvers = {
  createAttendee: createAttendeeResolver,
  updateAttendee: updateAttendeeResolver,
  approveAttendee: approveAttendeeResolver,
  declineAttendee: declineAttendeeResolver,
  changeAttendeeGuestlist: changeAttendeeGuestlistResolver,
  deleteAttendee: deleteAttendeeResolver,
  restoreAttendee: restoreAttendeeResolver,
  setAttendeeCustomFieldValues: setAttendeeCustomFieldValuesResolver,
  addAttendeeNote: addAttendeeNoteResolver,
  updateAttendeeNote: updateAttendeeNoteResolver,
  deleteAttendeeNote: deleteAttendeeNoteResolver,
  addRelatedAttendee: addRelatedAttendeeResolver,
  removeRelatedAttendee: removeRelatedAttendeeResolver,
  assignItem: assignItemResolver,
  removeAssignedItem: removeAssignedItemResolver,
} satisfies Pick<MutationResolvers, AttendeeMutationKey>;

export const attendeeTypeResolvers = {
  Attendee: attendeeFieldResolvers,
  AttendeeConnection: attendeeConnectionFieldResolvers,
  AttendeeCustomFieldValue: attendeeCustomFieldValueFieldResolvers,
  AttendeeNote: attendeeNoteFieldResolvers,
  RelatedAttendee: relatedAttendeeFieldResolvers,
  AssignedItem: assignedItemFieldResolvers,
} satisfies Pick<Resolvers, AttendeeTypeKey>;
