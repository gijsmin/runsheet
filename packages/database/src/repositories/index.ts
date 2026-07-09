import type { DbClient } from "../types";
import {
  type ActivityLogRepository,
  createActivityLogRepository,
} from "./activity-log.repo";
import {
  type AssignedItemsRepository,
  createAssignedItemsRepository,
} from "./assigned-items.repo";
import {
  type AttendeeCustomFieldValuesRepository,
  createAttendeeCustomFieldValuesRepository,
} from "./attendee-custom-field-values.repo";
import {
  type AttendeeDatesRepository,
  createAttendeeDatesRepository,
} from "./attendee-dates.repo";
import {
  type AttendeeRemarksRepository,
  createAttendeeRemarksRepository,
} from "./attendee-remarks.repo";
import {
  type AttendeesRepository,
  createAttendeesRepository,
} from "./attendees.repo";
import {
  type AuthIdentitiesRepository,
  createAuthIdentitiesRepository,
} from "./auth-identities.repo";
import {
  type AuthSessionsRepository,
  createAuthSessionsRepository,
} from "./auth-sessions.repo";
import {
  type BillingActionOutboxRepository,
  createBillingActionOutboxRepository,
} from "./billing-action-outbox.repo";
import {
  type CheckInRosterRepository,
  createCheckInRosterRepository,
} from "./check-in-roster.repo";
import {
  type CheckInsRepository,
  createCheckInsRepository,
} from "./check-ins.repo";
import {
  type CustomFieldsRepository,
  createCustomFieldsRepository,
} from "./custom-fields.repo";
import {
  createEmailChangeRequestsRepository,
  type EmailChangeRequestsRepository,
} from "./email-change-requests.repo";
import {
  createEmailOutboxRepository,
  type EmailOutboxRepository,
} from "./email-outbox.repo";
import {
  createEmailPreferencesRepository,
  type EmailPreferencesRepository,
} from "./email-preferences.repo";
import {
  createEmailVerificationsRepository,
  type EmailVerificationsRepository,
} from "./email-verifications.repo";
import {
  createEventDatesRepository,
  type EventDatesRepository,
} from "./event-dates.repo";
import {
  createEventMembershipsRepository,
  type EventMembershipsRepository,
} from "./event-memberships.repo";
import { createEventsRepository, type EventsRepository } from "./events.repo";
import { createFilesRepository, type FilesRepository } from "./files.repo";
import {
  createGuestlistsRepository,
  type GuestlistsRepository,
} from "./guestlists.repo";
import {
  createItemDateLimitsRepository,
  type ItemDateLimitsRepository,
} from "./item-date-limits.repo";
import {
  createItemDatesRepository,
  type ItemDatesRepository,
} from "./item-dates.repo";
import {
  createItemGuestlistsRepository,
  type ItemGuestlistsRepository,
} from "./item-guestlists.repo";
import { createItemsRepository, type ItemsRepository } from "./items.repo";
import {
  createOAuthStatesRepository,
  type OAuthStatesRepository,
} from "./oauth-states.repo";
import {
  createOrderContactsRepository,
  type OrderContactsRepository,
} from "./order-contacts.repo";
import {
  createOrderGuestlistAccessRepository,
  type OrderGuestlistAccessRepository,
} from "./order-guestlist-access.repo";
import {
  createOrderItemAllocationsRepository,
  type OrderItemAllocationsRepository,
} from "./order-item-allocations.repo";
import { createOrdersRepository, type OrdersRepository } from "./orders.repo";
import {
  createPartnerContactsRepository,
  type PartnerContactsRepository,
} from "./partner-contacts.repo";
import {
  createPartnersRepository,
  type PartnersRepository,
} from "./partners.repo";
import {
  createPasswordResetsRepository,
  type PasswordResetsRepository,
} from "./password-resets.repo";
import {
  createPermissionsRepository,
  type PermissionsRepository,
} from "./permissions.repo";
import {
  createRelatedAttendeesRepository,
  type RelatedAttendeesRepository,
} from "./related-attendees.repo";
import { createRolesRepository, type RolesRepository } from "./roles.repo";
import {
  createStripeEventsRepository,
  type StripeEventsRepository,
} from "./stripe-events.repo";
import {
  createTemplateAssignmentsRepository,
  type TemplateAssignmentsRepository,
} from "./template-assignments.repo";
import {
  createTemplatesRepository,
  type TemplatesRepository,
} from "./templates.repo";
import { createUsersRepository, type UsersRepository } from "./users.repo";
import {
  createWorkspaceBillingRepository,
  type WorkspaceBillingRepository,
} from "./workspace-billing.repo";
import {
  createWorkspaceInvitationsRepository,
  type WorkspaceInvitationsRepository,
} from "./workspace-invitations.repo";
import {
  createWorkspaceMembershipsRepository,
  type WorkspaceMembershipsRepository,
} from "./workspace-memberships.repo";
import {
  createWorkspacesRepository,
  type WorkspacesRepository,
} from "./workspaces.repo";

export type Repositories = {
  activityLog: ActivityLogRepository;
  assignedItems: AssignedItemsRepository;
  attendeeCustomFieldValues: AttendeeCustomFieldValuesRepository;
  attendeeDates: AttendeeDatesRepository;
  attendeeRemarks: AttendeeRemarksRepository;
  attendees: AttendeesRepository;
  relatedAttendees: RelatedAttendeesRepository;
  authIdentities: AuthIdentitiesRepository;
  authSessions: AuthSessionsRepository;
  billingActionOutbox: BillingActionOutboxRepository;
  checkInRoster: CheckInRosterRepository;
  checkIns: CheckInsRepository;
  emailChangeRequests: EmailChangeRequestsRepository;
  emailPreferences: EmailPreferencesRepository;
  emailOutbox: EmailOutboxRepository;
  emailVerifications: EmailVerificationsRepository;
  eventDates: EventDatesRepository;
  eventMemberships: EventMembershipsRepository;
  events: EventsRepository;
  files: FilesRepository;
  customFields: CustomFieldsRepository;
  guestlists: GuestlistsRepository;
  itemDateLimits: ItemDateLimitsRepository;
  itemDates: ItemDatesRepository;
  itemGuestlists: ItemGuestlistsRepository;
  items: ItemsRepository;
  oauthStates: OAuthStatesRepository;
  orderContacts: OrderContactsRepository;
  orderGuestlistAccess: OrderGuestlistAccessRepository;
  orderItemAllocations: OrderItemAllocationsRepository;
  orders: OrdersRepository;
  partnerContacts: PartnerContactsRepository;
  partners: PartnersRepository;
  passwordResets: PasswordResetsRepository;
  permissions: PermissionsRepository;
  roles: RolesRepository;
  stripeEvents: StripeEventsRepository;
  templateAssignments: TemplateAssignmentsRepository;
  templates: TemplatesRepository;
  users: UsersRepository;
  workspaceBilling: WorkspaceBillingRepository;
  workspaceInvitations: WorkspaceInvitationsRepository;
  workspaceMemberships: WorkspaceMembershipsRepository;
  workspaces: WorkspacesRepository;
};

/**
 * Builds the full repository bundle bound to a concrete Drizzle client.
 * @param db Root or transaction-scoped Drizzle client.
 */
export const createRepositories = (db: DbClient): Repositories => ({
  activityLog: createActivityLogRepository(db),
  assignedItems: createAssignedItemsRepository(db),
  attendeeCustomFieldValues: createAttendeeCustomFieldValuesRepository(db),
  attendeeDates: createAttendeeDatesRepository(db),
  attendeeRemarks: createAttendeeRemarksRepository(db),
  attendees: createAttendeesRepository(db),
  relatedAttendees: createRelatedAttendeesRepository(db),
  authIdentities: createAuthIdentitiesRepository(db),
  authSessions: createAuthSessionsRepository(db),
  billingActionOutbox: createBillingActionOutboxRepository(db),
  checkInRoster: createCheckInRosterRepository(db),
  checkIns: createCheckInsRepository(db),
  emailChangeRequests: createEmailChangeRequestsRepository(db),
  emailPreferences: createEmailPreferencesRepository(db),
  emailOutbox: createEmailOutboxRepository(db),
  emailVerifications: createEmailVerificationsRepository(db),
  eventDates: createEventDatesRepository(db),
  eventMemberships: createEventMembershipsRepository(db),
  events: createEventsRepository(db),
  files: createFilesRepository(db),
  customFields: createCustomFieldsRepository(db),
  guestlists: createGuestlistsRepository(db),
  itemDateLimits: createItemDateLimitsRepository(db),
  itemDates: createItemDatesRepository(db),
  itemGuestlists: createItemGuestlistsRepository(db),
  items: createItemsRepository(db),
  oauthStates: createOAuthStatesRepository(db),
  orderContacts: createOrderContactsRepository(db),
  orderGuestlistAccess: createOrderGuestlistAccessRepository(db),
  orderItemAllocations: createOrderItemAllocationsRepository(db),
  orders: createOrdersRepository(db),
  partnerContacts: createPartnerContactsRepository(db),
  partners: createPartnersRepository(db),
  passwordResets: createPasswordResetsRepository(db),
  permissions: createPermissionsRepository(db),
  roles: createRolesRepository(db),
  stripeEvents: createStripeEventsRepository(db),
  templateAssignments: createTemplateAssignmentsRepository(db),
  templates: createTemplatesRepository(db),
  users: createUsersRepository(db),
  workspaceBilling: createWorkspaceBillingRepository(db),
  workspaceInvitations: createWorkspaceInvitationsRepository(db),
  workspaceMemberships: createWorkspaceMembershipsRepository(db),
  workspaces: createWorkspacesRepository(db),
});

export type {
  WorkspaceActivityCursor,
  WorkspaceActivityFeedFilter,
} from "./activity-log/workspace-feed";
export {
  buildWorkspaceFeedWhereCondition,
  decodeWorkspaceActivityCursor,
  describeWorkspaceFeedWhereClauses,
  encodeWorkspaceActivityCursor,
} from "./activity-log/workspace-feed";
export type {
  CreateAssignedItemInput,
  OrderRequestCellCount,
} from "./assigned-items.repo";
export type { UpsertAttendeeCustomFieldValueInput } from "./attendee-custom-field-values.repo";
export type {
  CreateAttendeeDateInput,
  EventDateAttendeeReference,
} from "./attendee-dates.repo";
export type { CreateAttendeeRemarkInput } from "./attendee-remarks.repo";
export type {
  AttendeeStatusCountRow,
  AttendeesConnectionArgs,
  AttendeesConnectionCursor,
  AttendeesConnectionPage,
  CreateAttendeeInput,
  ListAttendeesFilter,
  UpdateAttendeeInput,
} from "./attendees.repo";
export {
  decodeAttendeesCursor,
  encodeAttendeesCursor,
} from "./attendees.repo";
export type {
  CreateBillingActionOutboxInput,
  MarkBillingActionOutboxExhaustedInput,
  MarkBillingActionOutboxFailedInput,
} from "./billing-action-outbox.repo";
export type {
  CheckInDateScopeValue,
  CheckInRosterConnectionArgs,
  CheckInRosterConnectionPage,
  CheckInRosterFacetCounts,
  CheckInRosterFilter,
  CheckInRosterItemSummary,
  CheckInStateFilterValue,
} from "./check-in-roster.repo";
export { parseDisplayNumberSearch } from "./check-in-roster.repo";
export type {
  CreateCheckInInput,
  UndoCheckInInput,
} from "./check-ins.repo";
export type {
  CreateCustomFieldInput,
  UpdateCustomFieldInput,
} from "./custom-fields.repo";
export type {
  InsertQueuedInput,
  MarkFailedInput,
  MarkSentInput,
  ScheduleRetryInput,
} from "./email-outbox.repo";
export type { ActiveFileReference, InsertPendingFileInput } from "./files.repo";
export type {
  CreateGuestlistInput,
  LargestEventGuestlistCount,
  UpdateGuestlistInput,
} from "./guestlists.repo";
export type {
  CreateItemDateLimitInput,
  ItemDateLimitSummary,
  PerDateLimitInput,
} from "./item-date-limits.repo";
export type {
  CreateItemDateInput,
  EventDateItemReference,
} from "./item-dates.repo";
export type {
  CreateItemGuestlistInput,
  GuestlistItemReference,
} from "./item-guestlists.repo";
export type { CreateItemInput, UpdateItemInput } from "./items.repo";
export type {
  CreateOrderContactInput,
  UpdateOrderContactInput,
} from "./order-contacts.repo";
export type { CreateOrderGuestlistAccessInput } from "./order-guestlist-access.repo";
export type { CreateOrderItemAllocationInput } from "./order-item-allocations.repo";
export type {
  CreateOrderInput,
  LargestEventOrderCount,
  ListOrdersFilter,
  OrderRow,
  UpdateOrderInput,
} from "./orders.repo";
export type {
  CreatePartnerContactInput,
  UpdatePartnerContactInput,
} from "./partner-contacts.repo";
export type {
  CreatePartnerInput,
  ListPartnersFilter,
  UpdatePartnerInput,
} from "./partners.repo";
export type { CreateRelatedAttendeeInput } from "./related-attendees.repo";
export type { UpdateCustomRoleInput } from "./roles.repo";
export type {
  TemplateAssignmentSlot,
  UpsertTemplateAssignmentInput,
} from "./template-assignments.repo";
export type {
  CreateTemplateInput,
  ListTemplatesFilter,
  TemplateListRow,
  TemplateReferenceCount,
  UpdateTemplateInput,
} from "./templates.repo";
export type {
  WorkspaceMembershipConnectionPage,
  WorkspaceMembershipEventAccessRow,
  WorkspaceRoleAssignmentKey,
} from "./workspace-memberships.repo";
export { roleAssignmentKey } from "./workspace-memberships.repo";
export type { UpdateWorkspaceInput } from "./workspaces.repo";
