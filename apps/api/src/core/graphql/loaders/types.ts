import type {
  AssignedItem,
  Attendee,
  AttendeeCustomFieldValue,
  AttendeeRemark,
  CheckIn,
  CustomField,
  Event,
  EventDate,
  EventMembership,
  File,
  Guestlist,
  Item,
  ItemDateLimitSummary,
  OrderContact,
  OrderGuestlistAccess,
  OrderItemAllocation,
  Partner,
  PartnerContact,
  RelatedAttendee,
  Repositories,
  Role,
  Template,
  TemplateListRow,
  User,
  Workspace,
  WorkspaceMembership,
} from "@runsheet/database";
import type DataLoader from "dataloader";

export type EventAccessSummary = {
  allEvents: boolean;
  specificEventCount: number;
};

export type WorkspaceMembershipByUserAndWorkspaceKey = {
  userId: string;
  workspaceId: string;
};

export type WorkspacePermissionsKey = {
  userId: string;
  workspaceId: string;
};

export type EventPermissionsKey = {
  userId: string;
  eventId: string;
};

export type RoleAssignedCountKey = {
  workspaceId: string;
  roleId: string;
  scope: "WORKSPACE" | "EVENT";
};

export type DataLoaders = {
  workspaceById: DataLoader<string, Workspace | null>;
  userById: DataLoader<string, User | null>;
  roleById: DataLoader<string, Role | null>;
  roleAssignedCount: DataLoader<RoleAssignedCountKey, number>;
  eventById: DataLoader<string, Event | null>;
  attendeeById: DataLoader<string, Attendee | null>;
  attendeeCustomFieldValuesByAttendeeId: DataLoader<
    string,
    AttendeeCustomFieldValue[]
  >;
  attendeeRemarksByAttendeeId: DataLoader<string, AttendeeRemark[]>;
  relatedAttendeesByAttendeeId: DataLoader<string, RelatedAttendee[]>;
  assignedItemsByAttendeeId: DataLoader<string, AssignedItem[]>;
  activeCheckInsByAttendeeId: DataLoader<string, CheckIn[]>;
  eventDatesByAttendeeId: DataLoader<string, EventDate[]>;
  attendeeCountByGuestlistId: DataLoader<string, number>;
  attendeeCountByEventId: DataLoader<string, number>;
  itemsByEventId: DataLoader<string, Item[]>;
  itemById: DataLoader<string, Item | null>;
  itemDateLimitsByItemId: DataLoader<string, ItemDateLimitSummary[]>;
  itemDatesByItemId: DataLoader<string, EventDate[]>;
  itemGuestlistsByItemId: DataLoader<string, Guestlist[]>;
  guestlistById: DataLoader<string, Guestlist | null>;
  guestlistsByEventId: DataLoader<string, Guestlist[]>;
  customFieldById: DataLoader<string, CustomField | null>;
  customFieldsByGuestlistId: DataLoader<string, CustomField[]>;
  orderContactsByOrderId: DataLoader<string, OrderContact[]>;
  orderGuestlistAccessByOrderId: DataLoader<string, OrderGuestlistAccess[]>;
  orderItemAllocationsByOrderId: DataLoader<string, OrderItemAllocation[]>;
  partnerById: DataLoader<string, Partner | null>;
  contactsByPartnerId: DataLoader<string, PartnerContact[]>;
  templateById: DataLoader<string, Template | null>;
  templatesByEventId: DataLoader<string, TemplateListRow[]>;
  templateReferenceCountById: DataLoader<string, number>;
  fileById: DataLoader<string, File | null>;
  eventDateById: DataLoader<string, EventDate | null>;
  eventDatesByEventId: DataLoader<string, EventDate[]>;
  workspaceMembershipByIdActive: DataLoader<string, WorkspaceMembership | null>;
  eventAccessSummaryByMembershipId: DataLoader<string, EventAccessSummary>;
  eventMembershipsByMembershipId: DataLoader<string, EventMembership[]>;
  workspaceMembershipByUserAndWorkspace: DataLoader<
    WorkspaceMembershipByUserAndWorkspaceKey,
    WorkspaceMembership | null
  >;
  workspacePermissions: DataLoader<
    WorkspacePermissionsKey,
    ReadonlySet<string>
  >;
  eventPermissions: DataLoader<EventPermissionsKey, ReadonlySet<string>>;
};

export type CreateDataLoadersDeps = {
  repos: Repositories;
};
