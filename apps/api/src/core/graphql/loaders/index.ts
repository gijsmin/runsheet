import { createEventDatesByAttendeeIdLoader } from "./attendee-dates";
import {
  createAssignedItemsByAttendeeIdLoader,
  createAttendeeByIdLoader,
  createAttendeeCountByEventIdLoader,
  createAttendeeCountByGuestlistIdLoader,
  createAttendeeCustomFieldValuesByAttendeeIdLoader,
  createAttendeeRemarksByAttendeeIdLoader,
  createRelatedAttendeesByAttendeeIdLoader,
} from "./attendees";
import { createActiveCheckInsByAttendeeIdLoader } from "./check-ins";
import {
  createEventByIdLoader,
  createEventDateByIdLoader,
  createEventDatesByEventIdLoader,
} from "./events";
import { createFileByIdLoader } from "./files";
import {
  createCustomFieldByIdLoader,
  createCustomFieldsByGuestlistIdLoader,
  createGuestlistByIdLoader,
  createGuestlistsByEventIdLoader,
} from "./guestlists";
import { createItemDateLimitsByItemIdLoader } from "./item-date-limits";
import { createItemDatesByItemIdLoader } from "./item-dates";
import { createItemGuestlistsByItemIdLoader } from "./item-guestlists";
import { createItemByIdLoader, createItemsByEventIdLoader } from "./items";
import {
  createEventAccessSummaryByMembershipIdLoader,
  createEventMembershipsByMembershipIdLoader,
  createWorkspaceMembershipByIdActiveLoader,
  createWorkspaceMembershipByUserAndWorkspaceLoader,
} from "./memberships";
import {
  createOrderContactsByOrderIdLoader,
  createOrderGuestlistAccessByOrderIdLoader,
  createOrderItemAllocationsByOrderIdLoader,
} from "./orders";
import {
  createContactsByPartnerIdLoader,
  createPartnerByIdLoader,
} from "./partners";
import { createRoleAssignedCountLoader, createRoleByIdLoader } from "./roles";
import {
  createTemplateByIdLoader,
  createTemplateReferenceCountByIdLoader,
  createTemplatesByEventIdLoader,
} from "./templates";
import type { CreateDataLoadersDeps, DataLoaders } from "./types";
import { createUserByIdLoader } from "./users";
import {
  createViewerEventPermissionsLoader,
  createViewerWorkspacePermissionsLoader,
} from "./viewer-permissions";
import { createWorkspaceByIdLoader } from "./workspaces";

export type { CreateDataLoadersDeps, DataLoaders } from "./types";

export const createDataLoaders = (
  deps: CreateDataLoadersDeps,
): DataLoaders => ({
  workspaceById: createWorkspaceByIdLoader(deps),
  userById: createUserByIdLoader(deps),
  roleById: createRoleByIdLoader(deps),
  roleAssignedCount: createRoleAssignedCountLoader(deps),
  eventById: createEventByIdLoader(deps),
  attendeeById: createAttendeeByIdLoader(deps),
  attendeeCustomFieldValuesByAttendeeId:
    createAttendeeCustomFieldValuesByAttendeeIdLoader(deps),
  attendeeRemarksByAttendeeId: createAttendeeRemarksByAttendeeIdLoader(deps),
  relatedAttendeesByAttendeeId: createRelatedAttendeesByAttendeeIdLoader(deps),
  assignedItemsByAttendeeId: createAssignedItemsByAttendeeIdLoader(deps),
  activeCheckInsByAttendeeId: createActiveCheckInsByAttendeeIdLoader(deps),
  eventDatesByAttendeeId: createEventDatesByAttendeeIdLoader(deps),
  attendeeCountByGuestlistId: createAttendeeCountByGuestlistIdLoader(deps),
  attendeeCountByEventId: createAttendeeCountByEventIdLoader(deps),
  itemsByEventId: createItemsByEventIdLoader(deps),
  itemById: createItemByIdLoader(deps),
  itemDateLimitsByItemId: createItemDateLimitsByItemIdLoader(deps),
  itemDatesByItemId: createItemDatesByItemIdLoader(deps),
  itemGuestlistsByItemId: createItemGuestlistsByItemIdLoader(deps),
  guestlistById: createGuestlistByIdLoader(deps),
  guestlistsByEventId: createGuestlistsByEventIdLoader(deps),
  customFieldById: createCustomFieldByIdLoader(deps),
  customFieldsByGuestlistId: createCustomFieldsByGuestlistIdLoader(deps),
  orderContactsByOrderId: createOrderContactsByOrderIdLoader(deps),
  orderGuestlistAccessByOrderId:
    createOrderGuestlistAccessByOrderIdLoader(deps),
  orderItemAllocationsByOrderId:
    createOrderItemAllocationsByOrderIdLoader(deps),
  partnerById: createPartnerByIdLoader(deps),
  contactsByPartnerId: createContactsByPartnerIdLoader(deps),
  templateById: createTemplateByIdLoader(deps),
  templatesByEventId: createTemplatesByEventIdLoader(deps),
  templateReferenceCountById: createTemplateReferenceCountByIdLoader(deps),
  fileById: createFileByIdLoader(deps),
  eventDateById: createEventDateByIdLoader(deps),
  eventDatesByEventId: createEventDatesByEventIdLoader(deps),
  workspaceMembershipByIdActive:
    createWorkspaceMembershipByIdActiveLoader(deps),
  eventAccessSummaryByMembershipId:
    createEventAccessSummaryByMembershipIdLoader(deps),
  eventMembershipsByMembershipId:
    createEventMembershipsByMembershipIdLoader(deps),
  workspaceMembershipByUserAndWorkspace:
    createWorkspaceMembershipByUserAndWorkspaceLoader(deps),
  workspacePermissions: createViewerWorkspacePermissionsLoader(deps),
  eventPermissions: createViewerEventPermissionsLoader(deps),
});
