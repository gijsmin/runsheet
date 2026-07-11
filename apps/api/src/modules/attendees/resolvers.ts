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
  attendeeRemarkFieldResolvers,
  checkInFieldResolvers,
  checkInRosterConnectionFieldResolvers,
  relatedAttendeeFieldResolvers,
} from "./fields";
import { addRelatedAttendeeResolver } from "./mutations/add-related-attendee";
import { approveAssignedItemsResolver } from "./mutations/approve-assigned-items";
import { approveAttendeeResolver } from "./mutations/approve-attendee";
import { assignItemResolver } from "./mutations/assign-item";
import { changeAttendeeGuestlistResolver } from "./mutations/change-attendee-guestlist";
import { checkInAttendeeResolver } from "./mutations/check-in-attendee";
import { createAttendeeResolver } from "./mutations/create-attendee";
import { createAttendeeRemarkResolver } from "./mutations/create-attendee-remark";
import { declineAssignedItemsResolver } from "./mutations/decline-assigned-items";
import { declineAttendeeResolver } from "./mutations/decline-attendee";
import { deleteAttendeeResolver } from "./mutations/delete-attendee";
import { deleteAttendeeRemarkResolver } from "./mutations/delete-attendee-remark";
import { issueAssignedItemResolver } from "./mutations/issue-assigned-item";
import { issueAssignedItemsResolver } from "./mutations/issue-assigned-items";
import { removeAssignedItemResolver } from "./mutations/remove-assigned-item";
import { removeRelatedAttendeeResolver } from "./mutations/remove-related-attendee";
import { restoreAssignedItemsResolver } from "./mutations/restore-assigned-items";
import { restoreAttendeeResolver } from "./mutations/restore-attendee";
import { revokeAssignedItemsResolver } from "./mutations/revoke-assigned-items";
import { setAttendeeCustomFieldValuesResolver } from "./mutations/set-attendee-custom-field-values";
import { undoAttendeeCheckInResolver } from "./mutations/undo-attendee-check-in";
import { undoIssueAssignedItemResolver } from "./mutations/undo-issue-assigned-item";
import { undoIssueAssignedItemsResolver } from "./mutations/undo-issue-assigned-items";
import { updateAttendeeResolver } from "./mutations/update-attendee";
import { updateAttendeeRemarkResolver } from "./mutations/update-attendee-remark";
import { attendeeResolver } from "./queries/attendee";
import { attendeeActivityResolver } from "./queries/attendee-activity";
import { attendeeByDisplayNumberResolver } from "./queries/attendee-by-display-number";
import { mobileEventChangesResolver } from "./queries/mobile-event-changes";

type AttendeeQueryKey =
  | "attendee"
  | "attendeeByDisplayNumber"
  | "attendeeActivity"
  | "mobileEventChanges";

type AttendeeMutationKey =
  | "createAttendee"
  | "updateAttendee"
  | "approveAttendee"
  | "declineAttendee"
  | "changeAttendeeGuestlist"
  | "deleteAttendee"
  | "restoreAttendee"
  | "setAttendeeCustomFieldValues"
  | "createAttendeeRemark"
  | "updateAttendeeRemark"
  | "deleteAttendeeRemark"
  | "addRelatedAttendee"
  | "removeRelatedAttendee"
  | "assignItem"
  | "removeAssignedItem"
  | "approveAssignedItems"
  | "declineAssignedItems"
  | "revokeAssignedItems"
  | "restoreAssignedItems"
  | "checkInAttendee"
  | "undoAttendeeCheckIn"
  | "issueAssignedItem"
  | "issueAssignedItems"
  | "undoIssueAssignedItem"
  | "undoIssueAssignedItems";

type AttendeeTypeKey =
  | "Attendee"
  | "AttendeeConnection"
  | "AttendeeCustomFieldValue"
  | "AttendeeRemark"
  | "RelatedAttendee"
  | "AssignedItem"
  | "CheckIn"
  | "CheckInRosterConnection";

export const attendeeQueryResolvers = {
  attendee: attendeeResolver,
  attendeeByDisplayNumber: attendeeByDisplayNumberResolver,
  attendeeActivity: attendeeActivityResolver,
  mobileEventChanges: mobileEventChangesResolver,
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
  createAttendeeRemark: createAttendeeRemarkResolver,
  updateAttendeeRemark: updateAttendeeRemarkResolver,
  deleteAttendeeRemark: deleteAttendeeRemarkResolver,
  addRelatedAttendee: addRelatedAttendeeResolver,
  removeRelatedAttendee: removeRelatedAttendeeResolver,
  assignItem: assignItemResolver,
  removeAssignedItem: removeAssignedItemResolver,
  approveAssignedItems: approveAssignedItemsResolver,
  declineAssignedItems: declineAssignedItemsResolver,
  revokeAssignedItems: revokeAssignedItemsResolver,
  restoreAssignedItems: restoreAssignedItemsResolver,
  checkInAttendee: checkInAttendeeResolver,
  undoAttendeeCheckIn: undoAttendeeCheckInResolver,
  issueAssignedItem: issueAssignedItemResolver,
  issueAssignedItems: issueAssignedItemsResolver,
  undoIssueAssignedItem: undoIssueAssignedItemResolver,
  undoIssueAssignedItems: undoIssueAssignedItemsResolver,
} satisfies Pick<MutationResolvers, AttendeeMutationKey>;

export const attendeeTypeResolvers = {
  Attendee: attendeeFieldResolvers,
  AttendeeConnection: attendeeConnectionFieldResolvers,
  AttendeeCustomFieldValue: attendeeCustomFieldValueFieldResolvers,
  AttendeeRemark: attendeeRemarkFieldResolvers,
  RelatedAttendee: relatedAttendeeFieldResolvers,
  AssignedItem: assignedItemFieldResolvers,
  CheckIn: checkInFieldResolvers,
  CheckInRosterConnection: checkInRosterConnectionFieldResolvers,
} satisfies Pick<Resolvers, AttendeeTypeKey>;
