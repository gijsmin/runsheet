export const typeDefs = /* GraphQL */ `
input AcceptWorkspaceInvitationInput {
  token: String!
}

type ActivityConnection {
  edges: [ActivityEdge!]!
  pageInfo: PageInfo!

  """
  Total matching rows. Computed on the first page only (no cursor); null on
  subsequent pages, where clients drive "load more" off pageInfo.hasNextPage.
  """
  totalCount: Int
}

type ActivityEdge {
  cursor: String!
  node: ActivityLogEntry!
}

type ActivityLogEntry {
  actorLabel: String
  actorType: String!
  actorUser: User
  actorUserId: ID
  createdAt: DateTime!
  event: Event
  eventId: ID
  id: ID!
  metadata: JSON!
  summary: String!
  targetAttendee: Attendee
  targetId: String!
  targetType: String!
  type: String!
  workspace: Workspace!
}

input AddRelatedAttendeeInput {
  relatedAttendeeId: ID!
  relationType: String
}

"""
Assign-time approval intent. API-level language only; it maps to the stored
AssignedItemStatus (PENDING_REVIEW maps to PENDING, APPROVED maps to APPROVED).
The APPROVED intent additionally requires the item.approve permission.
"""
enum AssignItemApprovalIntent {
  APPROVED
  PENDING_REVIEW
}

input AssignItemInput {
  """
  Status the new copies start with. When omitted, the default is permission-aware:
  APPROVED when the caller holds item.approve, otherwise PENDING_REVIEW. An
  explicit value always wins, and APPROVED requires the item.approve permission in
  addition to item.assign.
  """
  approvalIntent: AssignItemApprovalIntent
  eventDateId: ID
  itemId: ID!
  quantity: Int
}

type AssignedItem {
  createdAt: DateTime!
  createdBy: User
  eventDate: EventDate
  id: ID!

  """Source of the issuance; null when the item is not issued."""
  issueSource: AssignedItemIssueSource

  """Issuance timestamp (0035); null when the item is not issued."""
  issuedAt: DateTime

  """
  The user who issued the item, when the issuing actor was a user; else null.
  """
  issuedBy: User
  item: Item!

  """
  Current reviewer note (spec 0032); cleared when a declined row returns to pending.
  """
  reviewNote: String
  status: AssignedItemStatus!
  updatedAt: DateTime!
}

"""
Source of an item issuance (0035). The MVP writes only INTERNAL (attendee-detail
issuing); CHECK_IN, PORTAL_DOWNLOAD, and BRIEFING_PAGE_DOWNLOAD are stored for
forward-compat and written by other surfaces.
"""
enum AssignedItemIssueSource {
  BRIEFING_PAGE_DOWNLOAD
  CHECK_IN
  INTERNAL
  PORTAL_DOWNLOAD
}

enum AssignedItemStatus {
  APPROVED
  DECLINED
  PENDING
  REVOKED
}

enum AssignmentMode {
  DISABLED
  USE_TEMPLATE
}

type Attendee {
  """
  Latest active (not-undone) check-in for this attendee, or null. Requires
  checkin.view; resolves null for viewers without it.
  """
  activeCheckIn: CheckIn
  assignedItems: [AssignedItem!]!

  """
  Personal external briefing page URL. Contains a bearer access key; expose only
  to authenticated dashboard viewers who can read this attendee.
  """
  briefingUrl: String!

  """
  All active (not-undone) check-ins — one per checked-in event date. Requires
  checkin.view; resolves empty for viewers without it. Drives the per-date
  check-in state on the live check-in surface.
  """
  checkIns: [CheckIn!]!
  createdAt: DateTime!
  customFieldValues: [AttendeeCustomFieldValue!]!

  """
  Rendered display ID (code_prefix-displayNumber, e.g. CRW-42). Resolver-derived
  from the attendee's current guestlist prefix and never stored.
  """
  displayId: String!
  displayNumber: Int!
  email: String
  event: Event!

  """
  Event dates this attendee is expected/allowed to participate in, ordered by
  (startsAt, name, id). Empty only for events that have no dates.
  """
  eventDates: [EventDate!]!
  guestlist: Guestlist!
  id: ID!

  """
  Derived lifecycle stage (see AttendeeLifecycleStage). Reflects only the signals
  the viewer may see: check-in state requires checkin.view, issued state requires
  item read.
  """
  lifecycleStage: AttendeeLifecycleStage!
  name: String!
  relatedAttendees: [RelatedAttendee!]!
  remarks: [AttendeeRemark!]!

  """
  Current reviewer note (spec 0032); cleared when a declined row returns to pending.
  """
  reviewNote: String
  source: AttendeeSource!
  status: AttendeeStatus!
  updatedAt: DateTime!
}

type AttendeeConnection {
  edges: [AttendeeEdge!]!
  groupCounts: [AttendeeStatusCount!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type AttendeeCustomFieldValue {
  customField: CustomField!
  id: ID!
  value: JSON
}

input AttendeeCustomFieldValueInput {
  customFieldId: ID!
  value: JSON
}

type AttendeeEdge {
  cursor: String!
  node: Attendee!
}

"""
Derived attendee lifecycle stage (0035), computed server-side from status +
active check-in + the per-item issued tally so clients never re-implement
precedence: DECLINED > PENDING > CHECKED_IN > ISSUED (all issuable issued) >
APPROVED. Never a stored status.
"""
enum AttendeeLifecycleStage {
  APPROVED
  CHECKED_IN
  DECLINED
  ISSUED
  PENDING
}

type AttendeeRemark {
  body: String!
  createdAt: DateTime!
  createdBy: User

  """
  Free-text title / team of the remark author, read from their workspace
  membership at read time (e.g. "Production"). Null when the author has no title
  or is no longer a member. Internal-only, like the rest of the remark.
  """
  createdByTitle: String
  id: ID!
  updatedAt: DateTime!
}

enum AttendeeSource {
  INTERNAL
  ORDER_PORTAL
}

enum AttendeeStatus {
  APPROVED
  DECLINED
  PENDING
}

type AttendeeStatusCount {
  count: Int!
  status: AttendeeStatus!
}

input AttendeesFilter {
  guestlistId: ID
  includeDeleted: Boolean = false
  search: String
  status: AttendeeStatus
}

type AuthSessionInfo {
  city: String
  country: String
  createdAt: DateTime!
  expiresAt: DateTime!
  id: ID!
  ipAddress: String
  isCurrent: Boolean!
  userAgent: String
}

enum BillingInterval {
  MONTHLY
  YEARLY
}

type BillingPaymentMethod {
  brand: String!
  expMonth: Int
  expYear: Int
  last4: String!
}

type BillingPortalPayload {
  portalUrl: String!
}

type CancelEmailChangePayload {
  user: User!
}

input ChangePasswordInput {
  currentPassword: String!
  newPassword: String!
}

"""A check-in record (0035). Active while it has not been undone."""
type CheckIn {
  checkedInAt: DateTime!

  """
  The user who performed the check-in, when the actor was a user; else null.
  """
  checkedInBy: User

  """The event date selected at check-in, if any."""
  eventDate: EventDate
  id: ID!
}

input CheckInAttendeeInput {
  """
  Optional event date this check-in is recorded against. When given, it must be
  an event date of the attendee's own event.
  """
  eventDateId: ID
}

"""
Filters the check-in roster by whether the attendee attends the active date.
Ignored when no active eventDateId is supplied (e.g. single-date events).
"""
enum CheckInDateScope {
  ATTENDING
  EVERYONE
  NOT_ATTENDING
}

type CheckInRosterConnection {
  edges: [CheckInRosterEdge!]!
  facets: CheckInRosterFacets!
  pageInfo: PageInfo!

  """
  Fully-filtered result count (all filters, including the segment dimensions).
  """
  totalCount: Int!
}

type CheckInRosterEdge {
  cursor: String!
  itemSummary: CheckInRosterItemSummary!
  node: Attendee!

  """Count of non-deleted team remarks on this attendee."""
  remarkCount: Int!
}

"""
Facet counts for the current filter context. Each segment facet excludes its own
dimension (the check-in-state facets ignore the active checkInState; the
attendance facets ignore dateScope). total is the base count excluding both
segment dimensions; the connection totalCount is the fully-filtered result.
"""
type CheckInRosterFacets {
  attending: Int!
  checkedIn: Int!
  issues: Int!
  notAttending: Int!
  notCheckedIn: Int!
  total: Int!
}

input CheckInRosterFilter {
  checkInState: CheckInStateFilter
  dateScope: CheckInDateScope

  """
  Active operational check-in date; scopes the attendance filter + item counts.
  """
  eventDateId: ID
  guestlistId: ID
  search: String
  status: AttendeeStatus
}

"""
Per-row item issue progress for the active check-in date (server-derived counts).
"""
type CheckInRosterItemSummary {
  """Active (pending + approved) assigned copies valid for the active date."""
  assigned: Int!

  """Approved copies not yet issued (the issue targets)."""
  issuable: Int!

  """Approved copies already issued."""
  issued: Int!
}

"""
Filters the check-in roster by check-in state (scoped to the active date).
"""
enum CheckInStateFilter {
  CHECKED_IN
  ISSUES
  NOT_CHECKED_IN
}

type CheckoutSessionPayload {
  checkoutUrl: String!
}

type ConfirmEmailChangePayload {
  user: User!
}

input CreateAttendeeInput {
  customFieldValues: [AttendeeCustomFieldValueInput!]
  email: String

  """
  Event dates the attendee attends. Required (at least one) when the event has
  2+ dates; auto-assigned for single-date events; omit/empty for date-less events.
  """
  eventDateIds: [ID!]
  guestlistId: ID!
  name: String!
}

input CreateAttendeeRemarkInput {
  body: String!
}

input CreateCustomFieldInput {
  defaultValue: JSON
  description: String
  label: String!
  options: JSON
  portalEditable: Boolean
  required: Boolean
  sticky: Boolean
  type: CustomFieldType!
}

input CreateEventDateInput {
  endsAt: DateTime!
  isShowDay: Boolean
  name: String
  startsAt: DateTime!
}

input CreateEventInput {
  dates: [CreateEventSetupDateInput!]!
  description: String
  guestlists: [CreateEventSetupGuestlistInput!]!
  items: [CreateEventSetupItemInput!]
  location: String
  name: String!
  slug: String
  timezone: String!
}

input CreateEventSetupDateInput {
  endsAt: DateTime!
  isShowDay: Boolean!
  name: String
  startsAt: DateTime!
}

input CreateEventSetupGuestlistInput {
  color: String
  description: String
  name: String!
}

input CreateEventSetupItemInput {
  appliesToMode: ItemAppliesToMode!
  assignmentScope: ItemAssignmentScope
  category: ItemCategory!
  color: String
  description: String
  eventDateIndices: [Int!]
  guestlistIndices: [Int!]
  icon: String
  name: String!
  quantityLimit: Int
  quantityLimitMode: ItemQuantityLimitMode
}

input CreateFileUploadInput {
  contentType: String!
  eventId: ID
  kind: FileKind!
  name: String!
  sizeBytes: Int!
  workspaceId: ID
}

type CreateFileUploadPayload {
  expiresAt: DateTime!
  file: File!
  headers: [UploadHeader!]!
  method: String!
  uploadUrl: String!
}

input CreateGuestlistInput {
  codePrefix: String
  color: String
  description: String
  name: String!
  slug: String
}

input CreateItemInput {
  appliesToMode: ItemAppliesToMode!
  assignmentScope: ItemAssignmentScope
  category: ItemCategory!
  color: String
  description: String
  eventDateIds: [ID!]
  guestlistIds: [ID!]
  icon: String
  name: String!
  perDateLimits: [PerDateLimitInput!]
  quantityLimit: Int
  quantityLimitMode: ItemQuantityLimitMode
}

input CreateOrderInput {
  allowEditsAfterSubmit: Boolean
  approvalMode: OrderApprovalMode
  deadlineAt: DateTime
  instructions: String
  maxAttendees: Int
  partnerId: ID!
}

input CreatePartnerContactInput {
  email: String
  firstName: String!
  isPrimary: Boolean
  lastName: String
  notes: String
  phone: String
  role: String
}

input CreatePartnerInput {
  emailDomain: String
  name: String!
  notes: String
  phone: String
  type: PartnerType!
  website: String
}

input CreateRoleInput {
  description: String
  name: String!
  permissionKeys: [String!]
  scope: RoleScope!
}

input CreateTemplateInput {
  content: JSON
  description: String
  name: String!
  styleConfiguration: JSON

  """
  Email subject (email types only); ignored/normalized to null for page/portal types.
  """
  subject: String
  type: TemplateType!
}

input CreateWorkspaceInput {
  name: String!
  slug: String
}

type CustomField {
  createdAt: DateTime!
  defaultValue: JSON
  description: String
  guestlist: Guestlist!
  id: ID!
  key: String!
  label: String!
  options: JSON
  portalEditable: Boolean!
  required: Boolean!
  sortOrder: Int!
  status: CustomFieldStatus!
  sticky: Boolean!
  type: CustomFieldType!
  updatedAt: DateTime!
}

enum CustomFieldStatus {
  ACTIVE
  ARCHIVED
}

enum CustomFieldType {
  CHECKBOX
  DATE
  EMAIL
  LONG_TEXT
  MULTI_SELECT
  NUMBER
  PHONE
  SELECT
  TEXT
}

input CustomFieldsFilter {
  includeArchived: Boolean = false
  status: CustomFieldStatus
}

scalar DateTime

input DeactivateWorkspaceInput {
  reason: String
}

type DeactivateWorkspacePayload {
  workspace: Workspace!
}

"""
A pending account-email change for the currently signed-in user. Visible only
to the owner; pendingEmailChange returns null for every other caller.
"""
type EmailChangeRequest {
  createdAt: DateTime!
  expiresAt: DateTime!
  id: ID!
  newEmail: String!
}

type EmailPreference {
  category: EmailPreferenceCategory!
  emailType: String!
  enabled: Boolean!
  mandatory: Boolean!
}

enum EmailPreferenceCategory {
  BILLING
  PRODUCT
  SECURITY
  WORKSPACE
}

input EmailPreferenceInput {
  emailType: String!
  enabled: Boolean!
}

type Event {
  archivedAt: DateTime

  """
  Total non-deleted attendees on the event across all statuses, for list
  summaries. Null when the viewer lacks attendee.view on the event.
  """
  attendeeCount: Int
  attendees(after: String, filter: AttendeesFilter, first: Int): AttendeeConnection!

  """
  Server-filtered, cursor-paginated attendee roster for the live check-in
  surface (0035). Requires checkin.view permission.
  """
  checkInRoster(after: String, filter: CheckInRosterFilter, first: Int): CheckInRosterConnection!
  createdAt: DateTime!
  dates: [EventDate!]!

  """
  Set when the event is soft-deleted. Exposed so consumers (e.g. invitation
  event-grant classifiers) can render a stale state when an event grant
  references a now-deleted event.
  """
  deletedAt: DateTime
  description: String
  id: ID!
  image: File
  items(filter: ItemsFilter): [Item!]!
  location: String
  name: String!
  permissions: [String!]!
  scheduleState: EventScheduleState
  slug: String!
  status: EventStatus!
  templates(filter: TemplatesFilter): [Template!]!
  timezone: String!
  updatedAt: DateTime!
  workspace: Workspace!
}

type EventAccessSummary {
  allEvents: Boolean!
  specificEventCount: Int!
}

type EventDate {
  endsAt: DateTime!
  id: ID!
  isShowDay: Boolean!
  name: String
  startsAt: DateTime!
}

type EventMemberOption {
  id: ID!
  user: User!
}

type EventMembership {
  createdAt: DateTime!
  createdBy: User
  event: Event!
  id: ID!
  role: Role!
  updatedAt: DateTime!
  workspace: Workspace!
  workspaceMember: WorkspaceMember!
}

type EventMembershipConnection {
  edges: [EventMembershipEdge!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type EventMembershipEdge {
  cursor: String!
  node: EventMembership!
}

input EventMembershipFilter {
  eventId: ID
  memberId: ID
}

type EventRoleOption {
  description: String
  id: ID!
  isSystem: Boolean!
  key: String
  name: String!
}

enum EventScheduleState {
  CURRENT
  PAST
  UPCOMING
}

enum EventStatus {
  ACTIVE
  ARCHIVED
  DRAFT
}

type EventsConnection {
  edges: [EventsEdge!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type EventsEdge {
  cursor: String!
  node: Event!
}

"""
At most one of status and scheduleState may be set per request. Setting both
is rejected with extensions.code INVALID_FILTER. When scheduleState is set,
the resolver server-side forces status = ACTIVE.
"""
input EventsFilter {
  scheduleState: EventScheduleState
  search: String
  status: EventStatus
}

input EventsSort {
  direction: SortDirection!
  field: EventsSortField!
}

enum EventsSortField {
  DATE
  UPDATED
}

type File {
  completedAt: DateTime
  createdAt: DateTime!
  deletedAt: DateTime
  id: ID!
  kind: FileKind!
  mimeType: String
  name: String!
  sizeBytes: Int
  status: FileStatus!
  updatedAt: DateTime!
  url: String
}

enum FileKind {
  EVENT_IMAGE
  TEMPLATE_MEDIA
  USER_AVATAR
  WORKSPACE_LOGO
}

enum FileStatus {
  FAILED
  PENDING
  UPLOADED
}

type GoogleIdentity {
  email: String!
  id: ID!
  linkedAt: DateTime!
}

input GrantEventMembershipInput {
  eventId: ID!
  roleId: ID!
  workspaceMembershipId: ID!
}

type Guestlist {
  """
  Count of non-deleted attendees in this guestlist (all statuses). Requires attendee.view.
  """
  attendeeCount: Int!
  codePrefix: String!
  color: String
  createdAt: DateTime!
  customFields(filter: CustomFieldsFilter): [CustomField!]!
  description: String
  event: Event!
  id: ID!
  name: String!
  slug: String!
  sortOrder: Int!
  status: GuestlistStatus!
  updatedAt: DateTime!
}

enum GuestlistStatus {
  ACTIVE
  ARCHIVED
}

input GuestlistsFilter {
  includeArchived: Boolean = false
  status: GuestlistStatus
}

type InvitationUser {
  firstName: String
  id: ID!
  lastName: String
}

type InvitationWorkspace {
  id: ID!
  name: String!
  slug: String!
}

input InviteWorkspaceMemberEventGrantInput {
  eventId: ID!
  roleId: ID!
}

input InviteWorkspaceMemberInput {
  email: String!
  eventGrants: [InviteWorkspaceMemberEventGrantInput!]
  roleId: ID!
}

type InviteWorkspaceMemberPayload {
  emailSent: Boolean!
  invitation: WorkspaceInvitation!
}

type Invoice {
  amountDueCents: Int!
  createdAt: DateTime!
  currency: String!
  hostedInvoiceUrl: String
  id: ID!
  invoicePdfUrl: String
  status: String!
}

type InvoiceConnection {
  edges: [InvoiceEdge!]!
  pageInfo: PageInfo!
}

type InvoiceEdge {
  cursor: String!
  node: Invoice!
}

type Item {
  appliesToMode: ItemAppliesToMode!
  assignmentScope: ItemAssignmentScope!
  category: ItemCategory!
  color: String
  createdAt: DateTime!
  dateLimits: [ItemDateLimit!]!
  dates: [EventDate!]!
  description: String
  event: Event!
  icon: String
  id: ID!
  name: String!
  quantityLimit: Int
  quantityLimitMode: ItemQuantityLimitMode!
  sortOrder: Int!
  status: ItemStatus!
  targetGuestlists: [Guestlist!]!
  updatedAt: DateTime!
}

enum ItemAppliesToMode {
  NOT_DATE_SPECIFIC
  SPECIFIC_DATES
}

enum ItemAssignmentScope {
  ATTENDEES
  ATTENDEES_AND_ORDERS
  OPERATIONAL
  ORDERS
}

enum ItemCategory {
  ACCESS
  EQUIPMENT
  LOGISTICS
  MERCH
  OTHER
  VOUCHER
}

type ItemDateLimit {
  eventDate: EventDate!
  limit: Int!
}

enum ItemQuantityLimitMode {
  PER_DATE
  TOTAL
  UNLIMITED
}

enum ItemRequestScope {
  ATTENDEE
  ORDER
}

enum ItemStatus {
  ACTIVE
  ARCHIVED
}

input ItemsFilter {
  includeArchived: Boolean = false
  status: ItemStatus
}

scalar JSON

enum Language {
  EN
}

input LoginInput {
  email: String!
  password: String!
}

type Mutation {
  acceptWorkspaceInvitation(input: AcceptWorkspaceInvitationInput!): WorkspaceMembership!
  activateEvent(eventId: ID!): Event!
  addRelatedAttendee(attendeeId: ID!, input: AddRelatedAttendeeInput!): Attendee!
  approveAssignedItems(assignedItemIds: [ID!]!): Attendee!

  """
  Approves the attendee. With includeItems, also approves all their pending
  assigned items in the same transaction (requires item.approve).
  """
  approveAttendee(attendeeId: ID!, includeItems: Boolean): Attendee!

  """
  Strict approve: rejected while any child row is pending (spec 0032 D5).
  """
  approveOrder(orderId: ID!): Order!

  """Approves order item-request rows (both scopes). Requires item.approve."""
  approveOrderItemRequests(assignedItemIds: [ID!]!, orderId: ID!): Order!
  archiveCustomField(customFieldId: ID!): CustomField!
  archiveEvent(eventId: ID!): Event!
  archiveGuestlist(guestlistId: ID!): Guestlist!
  archiveItem(itemId: ID!): Item!
  archivePartner(partnerId: ID!): Partner!
  archivePartnerContact(contactId: ID!): PartnerContact!
  archiveTemplate(templateId: ID!): Template!
  assignItem(attendeeId: ID!, input: AssignItemInput!): Attendee!

  """
  Cancels the active pending email-change for the signed-in user. No-op when
  none exists.
  """
  cancelEmailChange: CancelEmailChangePayload!

  """
  Cancels a pending email-change via the link delivered to the old email.
  Public (token-proven). Does not touch sessions or cookies.
  """
  cancelEmailChangeByToken(token: String!): SuccessResponse!
  cancelWorkspaceSubscription(workspaceId: ID!): WorkspaceBilling!
  changeAttendeeGuestlist(attendeeId: ID!, guestlistId: ID!): Attendee!
  changePassword(input: ChangePasswordInput!): SuccessResponse!
  changeWorkspaceSubscriptionPlan(interval: BillingInterval!, planKey: PlanKey!, workspaceId: ID!): WorkspaceBilling!
  checkInAttendee(attendeeId: ID!, input: CheckInAttendeeInput!): Attendee!

  """Removes a slot's assignment; returns true when a row was deleted."""
  clearTemplateAssignment(eventId: ID!, guestlistId: ID, segmentId: ID, templateType: TemplateType!): Boolean!
  closeOrder(orderId: ID!): Order!
  completeFileUpload(fileId: ID!): File!

  """
  Completes an email change. Public (token-proven). Revokes all sessions and
  clears auth cookies on success; the caller must sign in again with the
  new email.
  """
  confirmEmailChange(token: String!): ConfirmEmailChangePayload!
  createAttendee(eventId: ID!, input: CreateAttendeeInput!): Attendee!
  createAttendeeRemark(attendeeId: ID!, input: CreateAttendeeRemarkInput!): Attendee!
  createCustomField(guestlistId: ID!, input: CreateCustomFieldInput!): CustomField!
  createEvent(input: CreateEventInput!, workspaceId: ID!): Event!
  createEventDate(eventId: ID!, input: CreateEventDateInput!): EventDate!
  createFileUpload(input: CreateFileUploadInput!): CreateFileUploadPayload!
  createGuestlist(eventId: ID!, input: CreateGuestlistInput!): Guestlist!
  createItem(eventId: ID!, input: CreateItemInput!): Item!
  createOrder(eventId: ID!, input: CreateOrderInput!): Order!
  createPartner(input: CreatePartnerInput!, workspaceId: ID!): Partner!
  createPartnerContact(input: CreatePartnerContactInput!, partnerId: ID!): PartnerContact!
  createRole(input: CreateRoleInput!, workspaceId: ID!): Role!
  createTemplate(eventId: ID!, input: CreateTemplateInput!): Template!
  createWorkspace(input: CreateWorkspaceInput!): Workspace!
  deactivateWorkspace(input: DeactivateWorkspaceInput, workspaceId: ID!): DeactivateWorkspacePayload!
  declineAssignedItems(assignedItemIds: [ID!]!, reviewNote: String): Attendee!

  """
  Declines the attendee. With includeItems, also declines all their pending
  assigned items in the same transaction (requires item.approve). Approved,
  issued, and revoked items are never touched.
  """
  declineAttendee(attendeeId: ID!, includeItems: Boolean, reviewNote: String): Attendee!
  declineOrder(orderId: ID!): Order!

  """
  Declines order item-request rows with an optional current reviewer note. Requires item.approve.
  """
  declineOrderItemRequests(assignedItemIds: [ID!]!, orderId: ID!, reviewNote: String): Order!
  deleteAttendee(attendeeId: ID!): Attendee!
  deleteAttendeeRemark(remarkId: ID!): Attendee!
  deleteEvent(eventId: ID!): Event!
  deleteFile(fileId: ID!): File!

  """Draft-only soft delete; frees the plan-limit slot."""
  deleteOrder(orderId: ID!): Boolean!
  deleteRole(roleId: ID!): Role!
  disconnectGoogleIdentity: User!
  grantEventMembership(input: GrantEventMembershipInput!): EventMembership!
  inviteWorkspaceMember(input: InviteWorkspaceMemberInput!, workspaceId: ID!): InviteWorkspaceMemberPayload!
  issueAssignedItem(assignedItemId: ID!): Attendee!
  issueAssignedItems(assignedItemIds: [ID!]!): Attendee!
  leaveWorkspace(workspaceId: ID!): SuccessResponse!
  login(input: LoginInput!): SuccessResponse!
  logout: SuccessResponse!
  openWorkspaceBillingPortal(workspaceId: ID!): BillingPortalPayload!
  reactivateWorkspaceSubscription(workspaceId: ID!): WorkspaceBilling!

  """
  Replaces the access key — invalidates all previously shared links and re-activates the portal.
  """
  regenerateOrderAccessKey(orderId: ID!): Order!
  register(input: RegisterInput!): SuccessResponse!
  removeAssignedItem(assignedItemId: ID!): Attendee!
  removeEventDate(eventDateId: ID!): ID!
  removeRelatedAttendee(attendeeId: ID!, relatedAttendeeId: ID!): Attendee!
  removeWorkspaceMember(memberId: ID!): WorkspaceMember!

  """
  Back to sent; child statuses are not wiped. Never available from closed.
  """
  reopenOrder(orderId: ID!): Order!
  reorderCustomFields(guestlistId: ID!, input: ReorderCustomFieldsInput!): [CustomField!]!
  reorderGuestlists(eventId: ID!, input: ReorderGuestlistsInput!): [Guestlist!]!
  reorderItems(eventId: ID!, input: ReorderItemsInput!): [Item!]!

  """
  Starts an account-email-change flow. Requires authentication. Sends a
  verification link to the new email and a security notification to the old
  email. Rejects when the new email is already in use or rate limits are hit.
  """
  requestEmailChange(newEmail: String!): RequestEmailChangePayload!
  requestEmailVerification: SuccessResponse!
  requestOrderChanges(input: RequestOrderChangesInput!, orderId: ID!): Order!
  requestPasswordReset(input: RequestPasswordResetInput!): SuccessResponse!

  """
  Re-sends the portal invite to one order contact (later-added contacts). Requires order.portal.manage.
  """
  resendOrderInvite(orderContactId: ID!, orderId: ID!): Order!
  resetPassword(input: ResetPasswordInput!): SuccessResponse!
  restoreAssignedItems(assignedItemIds: [ID!]!): Attendee!
  restoreAttendee(attendeeId: ID!): Attendee!
  restoreCustomField(customFieldId: ID!): CustomField!
  restoreEvent(eventId: ID!): Event!
  restoreGuestlist(guestlistId: ID!): Guestlist!
  restoreItem(itemId: ID!): Item!

  """
  Restores revoked order item-request rows back to pending review. Requires item.approve.
  """
  restoreOrderItemRequests(assignedItemIds: [ID!]!, orderId: ID!): Order!
  restorePartner(partnerId: ID!): Partner!
  restorePartnerContact(contactId: ID!): PartnerContact!
  restoreRole(roleId: ID!): Role!
  restoreTemplate(templateId: ID!): Template!
  restoreWorkspace(workspaceId: ID!): RestoreWorkspacePayload!

  """
  Returns the portal URL once per call; records order.portal_link_copied.
  """
  revealOrderPortalLink(orderId: ID!): RevealOrderPortalLinkPayload!
  revokeAllOtherSessions: RevokeAllOtherSessionsPayload!
  revokeAssignedItems(assignedItemIds: [ID!]!): Attendee!
  revokeEventMembership(eventMembershipId: ID!): ID!

  """Revokes approved order item-request rows. Requires item.approve."""
  revokeOrderItemRequests(assignedItemIds: [ID!]!, orderId: ID!): Order!

  """Sets portal_active = false without changing the key."""
  revokeOrderPortal(orderId: ID!): Order!
  revokeSession(sessionId: ID!): RevokeSessionPayload!
  revokeWorkspaceInvitation(invitationId: ID!): WorkspaceInvitation!

  """
  Render and queue an attendee email template for delivery to one attendee (internal).
  """
  sendAttendeeTemplateEmail(attendeeId: ID!, templateId: ID!): SendAttendeeTemplateEmailResult!

  """
  draft → sent: validates contacts/template/coverage, generates the access key, snapshots contacts, enqueues the invite.
  """
  sendOrder(orderId: ID!): Order!
  setAttendeeCustomFieldValues(attendeeId: ID!, input: SetAttendeeCustomFieldValuesInput!): Attendee!
  setEventImage(eventId: ID!, fileId: ID): Event!
  setPrimaryPartnerContact(contactId: ID!): PartnerContact!
  setTemplateAssignment(eventId: ID!, input: SetTemplateAssignmentInput!): TemplateAssignment!
  setUserAvatar(fileId: ID): User!
  setWorkspaceLogo(fileId: ID, workspaceId: ID!): Workspace!
  startWorkspaceCheckout(interval: BillingInterval!, planKey: PlanKey!, workspaceId: ID!): CheckoutSessionPayload!
  transferWorkspaceOwnership(demoteCallerToRoleId: ID!, targetMembershipId: ID!, workspaceId: ID!): TransferWorkspaceOwnershipPayload!

  """
  Undoes the attendee's active check-in for the given event date (omit for the
  date-less check-in). Other dates' check-ins are untouched.
  """
  undoAttendeeCheckIn(attendeeId: ID!, eventDateId: ID): Attendee!
  undoIssueAssignedItem(assignedItemId: ID!): Attendee!
  undoIssueAssignedItems(assignedItemIds: [ID!]!): Attendee!
  updateAttendee(attendeeId: ID!, input: UpdateAttendeeInput!): Attendee!
  updateAttendeeRemark(input: UpdateAttendeeRemarkInput!, remarkId: ID!): Attendee!
  updateCustomField(customFieldId: ID!, input: UpdateCustomFieldInput!): CustomField!
  updateEmailPreferences(input: UpdateEmailPreferencesInput!): [EmailPreference!]!
  updateEvent(eventId: ID!, input: UpdateEventInput!): Event!
  updateEventDate(eventDateId: ID!, input: UpdateEventDateInput!): EventDate!
  updateGuestlist(guestlistId: ID!, input: UpdateGuestlistInput!): Guestlist!
  updateItem(input: UpdateItemInput!, itemId: ID!): Item!
  updateMe(input: UpdateMeInput!): User!
  updateOrder(input: UpdateOrderInput!, orderId: ID!): Order!
  updatePartner(input: UpdatePartnerInput!, partnerId: ID!): Partner!
  updatePartnerContact(contactId: ID!, input: UpdatePartnerContactInput!): PartnerContact!
  updateRole(input: UpdateRoleInput!, roleId: ID!): Role!
  updateRolePermissions(permissionKeys: [String!]!, roleId: ID!): Role!
  updateTemplate(input: UpdateTemplateInput!, templateId: ID!): Template!
  updateWorkspace(input: UpdateWorkspaceInput!, workspaceId: ID!): Workspace!
  updateWorkspaceMember(input: UpdateWorkspaceMemberInput!, memberId: ID!): WorkspaceMember!
  updateWorkspaceMemberRole(memberId: ID!, roleId: ID!): WorkspaceMember!
  verifyEmail(token: String!): VerifyEmailPayload!
}

"""
A controlled, event-specific request to one workspace partner (spec 0032).
The portal access key is a bearer secret and is never projected here — the
only way to obtain the portal URL is the explicit revealOrderPortalLink
mutation.
"""
type Order {
  allowEditsAfterSubmit: Boolean!
  approvalMode: OrderApprovalMode!
  approvedAt: DateTime

  """
  The order's attendee rows (portal-submitted crew). Requires attendee.view.
  """
  attendees: [Attendee!]!
  badges: OrderDerivedBadges!
  changesRequestedMessage: String
  closedAt: DateTime
  contacts: [OrderContact!]!
  createdAt: DateTime!
  deadlineAt: DateTime
  declinedAt: DateTime

  """Rendered ORD-N code; derived, never stored."""
  displayCode: String!
  displayNumber: Int!
  event: Event!

  """Guestlists the partner may submit attendees into."""
  guestlistAccess: [Guestlist!]!
  id: ID!
  instructions: String
  itemAllocations: [OrderItemAllocation!]!

  """
  The order's item request rows in one scope, with attendee refs for grouping. Requires item.view.
  """
  itemRequests(scope: ItemRequestScope!): [OrderItemRequest!]!
  maxAttendees: Int
  partner: Partner!
  pendingCounts: OrderPendingCounts!
  portalActive: Boolean!
  portalLastOpenedAt: DateTime
  portalTemplate: Template
  status: OrderStatus!
  submittedAt: DateTime
  updatedAt: DateTime!
}

"""
Per-allocation usage counters. Pending + approved rows consume capacity;
declined, revoked, and removed rows free it (spec 0032 counting rule).
"""
type OrderAllocationCounters {
  approved: Int!
  pending: Int!
  remaining: Int!
  requested: Int!
}

enum OrderApprovalMode {
  AUTO_APPROVAL
  MANUAL_REVIEW
}

"""
A partner-contact recipient selection with its point-in-time send snapshot.
"""
type OrderContact {
  id: ID!
  inviteSentAt: DateTime
  isPrimary: Boolean!
  partnerContactId: ID!
  recipientEmail: String
  recipientName: String!
}

"""Derived read-time states (never stored; spec 0032 D4)."""
type OrderDerivedBadges {
  hasDeclinedRows: Boolean!
  locked: Boolean!
  needsPartnerChanges: Boolean!
  overdue: Boolean!
  partiallyApproved: Boolean!
  pendingReview: Boolean!
  portalOpened: Boolean!
}

type OrderItemAllocation {
  counters: OrderAllocationCounters!
  eventDate: EventDate
  id: ID!
  item: Item!
  limit: Int!
  scope: ItemRequestScope!
}

input OrderItemAllocationInput {
  eventDateId: ID
  itemId: ID!
  limit: Int!
  scope: ItemRequestScope!
}

"""One item request row in an order review queue."""
type OrderItemRequest {
  assignedItem: AssignedItem!

  """Set for scope=ATTENDEE rows; null for order-level rows."""
  attendee: Attendee
  scope: ItemRequestScope!
}

type OrderPendingCounts {
  pendingAttendeeItems: Int!
  pendingAttendees: Int!
  pendingOrderItems: Int!
  total: Int!
}

input OrderReviewRowInput {
  id: ID!
  reviewNote: String
}

enum OrderStatus {
  APPROVED
  CHANGES_REQUESTED
  CLOSED
  DECLINED
  DRAFT
  SENT
  SUBMITTED
}

input OrdersFilter {
  partnerId: ID
  status: OrderStatus
}

type PageInfo {
  endCursor: String
  hasNextPage: Boolean!
}

type Partner {
  """
  All non-deleted contacts (active + archived), ordered primary -> active -> archived. Requires partner.contacts.view.
  """
  contacts: [PartnerContact!]!
  createdAt: DateTime!
  emailDomain: String
  id: ID!
  name: String!
  notes: String
  phone: String
  status: PartnerStatus!
  type: PartnerType!
  updatedAt: DateTime!
  website: String
}

type PartnerContact {
  createdAt: DateTime!
  email: String
  firstName: String!
  id: ID!
  isPrimary: Boolean!
  lastName: String
  notes: String
  phone: String
  role: String
  status: PartnerContactStatus!
  updatedAt: DateTime!
}

enum PartnerContactStatus {
  ACTIVE
  ARCHIVED
}

enum PartnerStatus {
  ACTIVE
  ARCHIVED
}

enum PartnerType {
  AGENCY
  ARTIST
  CREW_COMPANY
  HOSPITALITY
  OTHER
  PRESS
  SECURITY
  SPONSOR
  SUPPLIER
  VOLUNTEER_ORGANIZATION
}

input PartnersFilter {
  includeArchived: Boolean = false
  search: String
  status: PartnerStatus
  type: PartnerType
}

input PerDateLimitInput {
  eventDateId: ID!
  limit: Int!
}

type Permission {
  category: String!
  description: String!
  key: String!
  label: String!
}

type Plan {
  currency: String!
  displayName: String!
  features: PlanFeatures!
  key: PlanKey!
  limits: PlanLimits!
  monthlyPriceCents: Int!
  yearlyMonthlyPriceCents: Int!
}

type PlanDowngradeOverrun {
  targetPlanKey: PlanKey!
  violations: [PlanDowngradeOverrunViolation!]!
  workspaceId: ID!
}

type PlanDowngradeOverrunViolation {
  current: Int!
  resource: String!
  targetLimit: Int!
}

type PlanFeatures {
  advancedAccessZones: Boolean!
  advancedAnalytics: Boolean!
  advancedAuditLog: Boolean!
  advancedExports: Boolean!
  advancedOrderForms: Boolean!
  advancedRolesAndPermissions: Boolean!
  apiAccess: Boolean!
  approvalWorkflows: Boolean!
  auditExport: Boolean!
  basicAnalytics: Boolean!
  basicCheckIn: Boolean!
  basicQrCodes: Boolean!
  communitySupport: Boolean!
  csvImportExport: Boolean!
  customDomain: Boolean!
  customEventBranding: Boolean!
  customFields: Boolean!
  customIntegrations: Boolean!
  customSenderName: Boolean!
  customSla: Boolean!
  dataProcessingReview: Boolean!
  dedicatedOnboarding: Boolean!
  dedicatedSupport: Boolean!
  duplicateDetection: Boolean!
  emailConfirmations: Boolean!
  extendedAuditRetention: Boolean!
  guestlistFilters: Boolean!
  hardwareSupport: Boolean!
  multiTeamPortals: Boolean!
  multiVenue: Boolean!
  prioritySupport: Boolean!
  reusableTemplates: Boolean!
  runsheetBrandingRequired: Boolean!
  segmentedEmails: Boolean!
  sso: Boolean!
  standardSupport: Boolean!
  webhooksIntegrations: Boolean!
}

enum PlanKey {
  ENTERPRISE
  FREE
  PRO
  SCALE
}

type PlanLimits {
  activeEvents: Int
  attendeesPerEvent: Int
  guestlistsPerEvent: Int
  partnerOrdersPerEvent: Int
  workspaceUsers: Int
}

type Query {
  attendee(id: ID!): Attendee
  attendeeActivity(after: String, attendeeId: ID!, first: Int): ActivityConnection!
  attendeeByDisplayNumber(displayNumber: Int!, eventId: ID!): Attendee
  event(id: ID!): Event
  eventBySlug(eventSlug: String!, workspaceSlug: String!): Event
  eventDates(eventId: ID!): [EventDate!]!
  eventMemberOptions(eventId: ID!): [EventMemberOption!]!
  eventMemberships(filter: EventMembershipFilter, workspaceId: ID!): [EventMembership!]!
  eventRoleOptions(eventId: ID!): [EventRoleOption!]!
  events(after: String, filter: EventsFilter, first: Int, sort: EventsSort, workspaceSlug: String!): EventsConnection!
  file(id: ID!): File
  guestlist(id: ID!): Guestlist
  guestlists(eventId: ID!, filter: GuestlistsFilter): [Guestlist!]!
  invitationByToken(token: String!): WorkspaceInvitationPreview
  item(id: ID!): Item
  me: User!
  myActiveSessions: [AuthSessionInfo!]!
  myEmailPreferences: [EmailPreference!]!
  myWorkspaces: [WorkspaceMembership!]!
  order(id: ID!): Order

  """
  Preview an order_page template rendered with a chosen order's context (internal preview-as-order).
  """
  orderTemplatePreview(orderId: ID!, templateId: ID!): TemplatePreviewResult!

  """Event-scoped order list. Requires order.view."""
  orders(eventId: ID!, filter: OrdersFilter): [Order!]!
  partner(id: ID!): Partner
  partnerActivity(after: String, first: Int, partnerId: ID!): ActivityConnection!
  partners(filter: PartnersFilter, workspaceId: ID!): [Partner!]!
  permissionCatalog(workspaceId: ID!): [Permission!]!
  planCatalog: [Plan!]!
  planDowngradeOverrun(targetPlanKey: PlanKey!, workspaceId: ID!): PlanDowngradeOverrun!
  restorableWorkspace(workspaceId: ID!): Workspace
  role(roleId: ID!, workspaceId: ID!): Role
  roles(includeDeleted: Boolean = false, scope: RoleScope, workspaceId: ID!): [Role!]!
  template(id: ID!): Template

  """
  Briefing template assignments for an event + template type (event.templates.manage).
  """
  templateAssignments(eventId: ID!, templateType: TemplateType!): [TemplateAssignment!]!

  """
  Preview a briefing-page or attendee-email template rendered for a selected attendee (internal).
  """
  templatePreview(attendeeId: ID!, templateId: ID!): TemplatePreviewResult!
  workspace(id: ID, slug: String): Workspace
  workspaceActivity(after: String, filter: WorkspaceActivityFilterInput, first: Int, workspaceId: ID!): ActivityConnection!
  workspaceBilling(workspaceId: ID!): WorkspaceBilling!
  workspaceBillingInvoices(after: String, first: Int, workspaceId: ID!): InvoiceConnection!
  workspaceBillingUsage(workspaceId: ID!): WorkspaceBillingUsage!
  workspaceBySlug(slug: String!): Workspace
  workspaceInvitations(includeAccepted: Boolean = false, includeRevoked: Boolean = false, workspaceId: ID!): [WorkspaceInvitation!]!
  workspaceMember(memberId: ID!, workspaceId: ID!): WorkspaceMember
  workspaceMembers(status: [WorkspaceMembershipStatus!], workspaceId: ID!): [WorkspaceMember!]!
}

input RegisterInput {
  email: String!
  firstName: String
  lastName: String
  password: String!
}

type RelatedAttendee {
  attendee: Attendee!
  id: ID!
  relationType: String
}

input ReorderCustomFieldsInput {
  customFieldIds: [ID!]!
}

input ReorderGuestlistsInput {
  guestlistIds: [ID!]!
}

input ReorderItemsInput {
  itemIds: [ID!]!
}

type RequestEmailChangePayload {
  request: EmailChangeRequest!
}

input RequestOrderChangesInput {
  declineAttendeeRows: [OrderReviewRowInput!]
  declineItemRows: [OrderReviewRowInput!]
  message: String!
}

input RequestPasswordResetInput {
  email: String!
}

input ResetPasswordInput {
  newPassword: String!
  token: String!
}

type RestoreWorkspacePayload {
  workspace: Workspace!
}

"""
One-time payload for the explicit portal-link reveal. Clients must not write
this to any normalized cache or persistent storage.
"""
type RevealOrderPortalLinkPayload {
  portalUrl: String!
}

type RevokeAllOtherSessionsPayload {
  revokedCount: Int!
}

type RevokeSessionPayload {
  signedOutCurrent: Boolean!
  success: Boolean!
}

type Role {
  assignedEventMemberships(after: String, first: Int): EventMembershipConnection!
  assignedInvitations(after: String, first: Int): WorkspaceInvitationConnection!
  assignedMemberCount: Int!
  assignedMembers(after: String, first: Int): WorkspaceMemberConnection!
  createdAt: DateTime!
  description: String
  id: ID!
  isDeleted: Boolean!
  isSystem: Boolean!
  key: String
  name: String!
  permissions: [Permission!]!
  scope: RoleScope!
  updatedAt: DateTime!
}

enum RoleScope {
  EVENT
  WORKSPACE
}

"""
Result of queuing an attendee email template for delivery to one attendee (internal).
"""
type SendAttendeeTemplateEmailResult {
  """Outbox id of the queued email; present only when status is QUEUED."""
  emailId: ID

  """Member-friendly explanation when status is not QUEUED."""
  message: String
  status: SendAttendeeTemplateEmailStatus!
}

enum SendAttendeeTemplateEmailStatus {
  ATTENDEE_NOT_FOUND
  INVALID_CONTENT
  MISSING_ACTION_URL
  MISSING_RECIPIENT
  MISSING_REQUIRED_BLOCK
  MISSING_SUBJECT
  QUEUED
  TEMPLATE_NOT_FOUND
  UNAVAILABLE
  UNSUPPORTED_TYPE
}

input SetAttendeeCustomFieldValuesInput {
  values: [AttendeeCustomFieldValueInput!]!
}

"""
Set or replace a briefing template assignment for a slot. A non-null templateId
sets the slot to that template (use_template); omitting templateId disables the
slot (opt-out). segmentId is reserved for a later release. 0038A supports
guestlist-level briefing_page slots only.
"""
input SetTemplateAssignmentInput {
  guestlistId: ID
  segmentId: ID
  templateId: ID
  templateType: TemplateType!
}

enum SortDirection {
  ASC
  DESC
}

type Subscription {
  _empty: String
}

enum SubscriptionStatus {
  ACTIVE
  CANCELED
  FREE
  INCOMPLETE
  PAST_DUE
  TRIALING
  UNPAID
}

"""
Generic success acknowledgement for mutations and endpoints whose
side-effect lives outside the GraphQL response body (e.g. cookies set
by the server). Reuse instead of inventing per-mutation Ack types.
"""
type SuccessResponse {
  success: Boolean!
}

type Template {
  """Structured TemplateDocument JSON (never raw Tiptap JSON)."""
  content: JSON!
  createdAt: DateTime!
  description: String
  event: Event!
  id: ID!
  name: String!

  """
  Number of non-deleted guestlists referencing this template (briefing slot).
  """
  referencedByCount: Int!
  status: TemplateStatus!

  """Simple global style configuration; null until the author sets one."""
  styleConfiguration: JSON

  """Email subject — present only for email template types; null otherwise."""
  subject: String
  type: TemplateType!
  updatedAt: DateTime!
}

type TemplateAssignment {
  createdAt: DateTime!

  """The guestlist this slot targets; null is an event-level slot."""
  guestlist: Guestlist
  id: ID!
  mode: AssignmentMode!

  """The assigned template; null when the slot is disabled."""
  template: Template
  templateType: TemplateType!
  updatedAt: DateTime!
}

"""
Result of previewing a template rendered for a selected attendee (internal).
"""
type TemplatePreviewResult {
  """Member-friendly explanation when status is not OK."""
  message: String

  """Resolved TemplateRenderModel JSON; present only when status is OK."""
  model: JSON
  status: TemplatePreviewStatus!

  """
  Resolved email subject; present only for email templates when status is OK.
  """
  subject: String
}

enum TemplatePreviewStatus {
  ATTENDEE_NOT_FOUND
  INVALID_CONTENT
  MISSING_REQUIRED_BLOCK
  MISSING_SUBJECT
  OK
  ORDER_NOT_FOUND
  TEMPLATE_NOT_FOUND
  UNAVAILABLE
  UNSUPPORTED_TYPE
}

enum TemplateStatus {
  ACTIVE
  ARCHIVED
}

enum TemplateType {
  ATTENDEE_EMAIL
  BRIEFING_PAGE
  ORDER_EMAIL
  ORDER_PAGE
}

input TemplatesFilter {
  includeArchived: Boolean = false
  status: TemplateStatus
  type: TemplateType
}

type TransferWorkspaceOwnershipPayload {
  newOwner: WorkspaceMember!
  previousOwner: WorkspaceMember!
  workspace: Workspace!
}

input UpdateAttendeeInput {
  customFieldValues: [AttendeeCustomFieldValueInput!]
  email: String

  """
  Replaces the attendee's selected event dates. Omit to leave dates unchanged; an
  explicit empty list re-resolves under the same rules as create.
  """
  eventDateIds: [ID!]
  guestlistId: ID
  name: String
}

input UpdateAttendeeRemarkInput {
  body: String!
}

input UpdateCustomFieldInput {
  defaultValue: JSON
  description: String
  label: String
  options: JSON
  portalEditable: Boolean
  required: Boolean
  sticky: Boolean
}

input UpdateEmailPreferencesInput {
  preferences: [EmailPreferenceInput!]!
}

input UpdateEventDateInput {
  endsAt: DateTime
  isShowDay: Boolean
  name: String
  startsAt: DateTime
}

input UpdateEventInput {
  description: String
  location: String
  name: String
  slug: String
  timezone: String
}

input UpdateGuestlistInput {
  codePrefix: String
  color: String
  description: String
  name: String
  slug: String
}

input UpdateItemInput {
  appliesToMode: ItemAppliesToMode
  assignmentScope: ItemAssignmentScope
  category: ItemCategory
  color: String
  description: String
  eventDateIds: [ID!]
  guestlistIds: [ID!]
  icon: String
  name: String
  perDateLimits: [PerDateLimitInput!]
  quantityLimit: Int
  quantityLimitMode: ItemQuantityLimitMode
}

input UpdateMeInput {
  firstName: String
  language: Language
  lastName: String
  timezone: String
}

"""
Patch-style configuration update. Collection fields carry the full desired
set and are diffed server-side. Lifecycle fields are not editable here.
"""
input UpdateOrderInput {
  allocations: [OrderItemAllocationInput!]
  allowEditsAfterSubmit: Boolean
  approvalMode: OrderApprovalMode
  deadlineAt: DateTime
  guestlistIds: [ID!]
  instructions: String
  maxAttendees: Int
  partnerContactIds: [ID!]
  portalTemplateId: ID
}

input UpdatePartnerContactInput {
  email: String
  firstName: String
  isPrimary: Boolean
  lastName: String
  notes: String
  phone: String
  role: String
}

input UpdatePartnerInput {
  emailDomain: String
  name: String
  notes: String
  phone: String
  type: PartnerType
  website: String
}

input UpdateRoleInput {
  description: String
  name: String
}

input UpdateTemplateInput {
  content: JSON
  description: String
  name: String
  styleConfiguration: JSON

  """
  Email subject (email types only); ignored/normalized to null for page/portal types.
  """
  subject: String

  """Type is immutable after creation; an attempt to change it is rejected."""
  type: TemplateType
}

input UpdateWorkspaceInput {
  defaultLocale: String
  defaultTimezone: String
  name: String
  slug: String
  startOfWeek: WorkspaceStartOfWeek
}

"""
Input for the updateWorkspaceMember mutation. The title field sets the member's
free-text title; an empty string clears it. Validated server-side (trimmed, max
80 chars).
"""
input UpdateWorkspaceMemberInput {
  title: String
}

type UploadHeader {
  name: String!
  value: String!
}

type User {
  avatar: File
  createdAt: DateTime!
  email: String!
  emailVerifiedAt: DateTime
  firstName: String
  googleIdentity: GoogleIdentity
  id: ID!
  language: Language!
  lastName: String

  """
  The pending account-email change for this user, when one is active. Only
  visible to the owner. Null for every other authed or anonymous caller.
  """
  pendingEmailChange: EmailChangeRequest
  timezone: String
}

type VerifyEmailPayload {
  success: Boolean!
  user: User
}

type Workspace {
  createdAt: DateTime!
  deactivatedAt: DateTime
  deactivatedBy: User
  defaultLocale: String
  defaultTimezone: String
  id: ID!
  logo: File
  name: String!
  permissions: [String!]!
  role: Role
  slug: String!
  startOfWeek: WorkspaceStartOfWeek
  updatedAt: DateTime!
}

input WorkspaceActivityFilterInput {
  actorUserIds: [ID!]
  includeEventScoped: Boolean
  since: DateTime
  types: [String!]
  until: DateTime
}

type WorkspaceBilling {
  billingEmail: String
  billingInterval: BillingInterval
  cancelAtPeriodEnd: Boolean!
  currentPeriodEnd: DateTime
  defaultPaymentMethod: BillingPaymentMethod
  lastSyncedAt: DateTime
  nextPaymentAttemptAt: DateTime
  overLimit: Boolean!
  pendingEffectiveAt: DateTime
  pendingInterval: BillingInterval
  pendingPlanKey: PlanKey
  planKey: PlanKey!
  subscriptionStatus: SubscriptionStatus!
  workspaceId: ID!
}

type WorkspaceBillingUsage {
  activeEventsLimit: Int
  activeEventsUsed: Int!
  attendeesPerEventLimit: Int
  guestlistsPerEventLimit: Int
  largestEventAttendeesUsed: Int!
  largestEventGuestlistsUsed: Int!
  largestEventName: String
  largestEventPartnerOrdersUsed: Int!
  partnerOrdersPerEventLimit: Int
  usagePeriodStart: DateTime!
  workspaceId: ID!
  workspaceUsersLimit: Int
  workspaceUsersUsed: Int!
}

type WorkspaceInvitation {
  acceptedAt: DateTime
  acceptedBy: User
  createdAt: DateTime!
  email: String!
  eventAccessSummary: EventAccessSummary!
  eventGrants: [WorkspaceInvitationEventGrant!]!
  expiresAt: DateTime!
  id: ID!
  invitedBy: User!
  revokedAt: DateTime
  role: Role!
  status: WorkspaceInvitationStatus!
  updatedAt: DateTime!
  workspace: Workspace!
}

type WorkspaceInvitationConnection {
  edges: [WorkspaceInvitationEdge!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type WorkspaceInvitationEdge {
  cursor: String!
  node: WorkspaceInvitation!
}

type WorkspaceInvitationEventGrant {
  createdAt: DateTime!
  event: Event!
  grantedBy: User!
  role: Role!
}

type WorkspaceInvitationPreview {
  email: String!
  expiresAt: DateTime!
  id: ID!
  invitedBy: InvitationUser!
  role: Role!
  status: WorkspaceInvitationStatus!
  workspace: InvitationWorkspace!
}

enum WorkspaceInvitationStatus {
  ACCEPTED
  EXPIRED
  PENDING
  REVOKED
}

type WorkspaceMember {
  activity(after: String, filter: WorkspaceMemberActivityFilterInput, first: Int): ActivityConnection!
  createdAt: DateTime!
  eventAccessSummary: EventAccessSummary!
  eventMemberships: [EventMembership!]!
  id: ID!
  invitedBy: User
  joinedAt: DateTime!
  removedAt: DateTime
  role: Role!
  status: WorkspaceMembershipStatus!

  """
  Optional free-text job title / team for the member (e.g. "Production"). Shown
  as the author sub-label on internal attendee notes. Null when unset.
  """
  title: String
  updatedAt: DateTime!
  user: User!
  workspace: Workspace!
}

input WorkspaceMemberActivityFilterInput {
  eventIds: [ID!]
  query: String
  types: [String!]
}

type WorkspaceMemberConnection {
  edges: [WorkspaceMemberEdge!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type WorkspaceMemberEdge {
  cursor: String!
  node: WorkspaceMember!
}

type WorkspaceMembership {
  id: ID!
  joinedAt: DateTime
  role: Role!
  status: WorkspaceMembershipStatus!
  user: User!
  workspace: Workspace!
}

enum WorkspaceMembershipStatus {
  ACTIVE
  REMOVED
}

enum WorkspaceStartOfWeek {
  MONDAY
  SUNDAY
}
`;
