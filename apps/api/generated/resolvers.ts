import type { GraphQLResolveInfo, GraphQLScalarType, GraphQLScalarTypeConfig } from 'graphql';
import type { ActivityLogEntryParent } from '../src/modules/activity/mapper';
import type { AttendeeParent, AttendeeConnectionParent, AttendeeCustomFieldValueParent, AttendeeRemarkParent, RelatedAttendeeParent, AssignedItemParent, CheckInParent, CheckInRosterConnectionParent } from '../src/modules/attendees/mapper';
import type { FileParent } from '../src/modules/files/mapper';
import type { WorkspaceParent } from '../src/modules/workspaces/workspace/mapper';
import type { WorkspaceMemberParent } from '../src/modules/workspaces/members/mapper';
import type { WorkspaceMembershipParent } from '../src/modules/workspaces/memberships/mapper';
import type { WorkspaceInvitationParent, WorkspaceInvitationEventGrantParent } from '../src/modules/workspaces/invitations/mapper';
import type { WorkspaceInvitationPreviewParent } from '../src/modules/invitations/mapper';
import type { RoleParent } from '../src/modules/workspaces/roles/mapper';
import type { EventParent } from '../src/modules/events/mapper';
import type { EventMembershipParent } from '../src/modules/events/memberships/mapper';
import type { ItemParent } from '../src/modules/items/mapper';
import type { ItemDateLimitParent } from '../src/modules/items/fields';
import type { GuestlistParent } from '../src/modules/guestlists/mapper';
import type { CustomFieldParent } from '../src/modules/guestlists/custom-fields/mapper';
import type { OrderParent, OrderContactParent } from '../src/modules/orders/mapper';
import type { OrderItemAllocationParent, OrderItemRequestParent } from '../src/modules/orders/fields';
import type { PartnerParent } from '../src/modules/partners/mapper';
import type { PartnerContactParent } from '../src/modules/partners/contacts/mapper';
import type { TemplateParent } from '../src/modules/templates/mapper';
import type { TemplateAssignmentParent } from '../src/modules/templates/assignments/mapper';
import type { UserParent } from '../src/modules/users/mapper';
import type { GraphQLContext } from '../src/core/graphql/context';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  DateTime: { input: Date | string; output: Date | string; }
  JSON: { input: unknown; output: unknown; }
};

export type AcceptWorkspaceInvitationInput = {
  token: Scalars['String']['input'];
};

export type ActivityConnection = {
  __typename?: 'ActivityConnection';
  edges: Array<ActivityEdge>;
  pageInfo: PageInfo;
  /**
   * Total matching rows. Computed on the first page only (no cursor); null on
   * subsequent pages, where clients drive "load more" off pageInfo.hasNextPage.
   */
  totalCount?: Maybe<Scalars['Int']['output']>;
};

export type ActivityEdge = {
  __typename?: 'ActivityEdge';
  cursor: Scalars['String']['output'];
  node: ActivityLogEntry;
};

export type ActivityLogEntry = {
  __typename?: 'ActivityLogEntry';
  actorLabel?: Maybe<Scalars['String']['output']>;
  actorType: Scalars['String']['output'];
  actorUser?: Maybe<User>;
  actorUserId?: Maybe<Scalars['ID']['output']>;
  createdAt: Scalars['DateTime']['output'];
  event?: Maybe<Event>;
  eventId?: Maybe<Scalars['ID']['output']>;
  id: Scalars['ID']['output'];
  metadata: Scalars['JSON']['output'];
  summary: Scalars['String']['output'];
  targetAttendee?: Maybe<Attendee>;
  targetId: Scalars['String']['output'];
  targetType: Scalars['String']['output'];
  type: Scalars['String']['output'];
  workspace: Workspace;
};

export type AddRelatedAttendeeInput = {
  relatedAttendeeId: Scalars['ID']['input'];
  relationType?: InputMaybe<Scalars['String']['input']>;
};

/**
 * Assign-time approval intent. API-level language only; it maps to the stored
 * AssignedItemStatus (PENDING_REVIEW maps to PENDING, APPROVED maps to APPROVED).
 * The APPROVED intent additionally requires the item.approve permission.
 */
export type AssignItemApprovalIntent =
  | 'APPROVED'
  | 'PENDING_REVIEW';

export type AssignItemInput = {
  /**
   * Status the new copies start with. When omitted, the default is permission-aware:
   * APPROVED when the caller holds item.approve, otherwise PENDING_REVIEW. An
   * explicit value always wins, and APPROVED requires the item.approve permission in
   * addition to item.assign.
   */
  approvalIntent?: InputMaybe<AssignItemApprovalIntent>;
  eventDateId?: InputMaybe<Scalars['ID']['input']>;
  itemId: Scalars['ID']['input'];
  quantity?: InputMaybe<Scalars['Int']['input']>;
};

export type AssignedItem = {
  __typename?: 'AssignedItem';
  createdAt: Scalars['DateTime']['output'];
  createdBy?: Maybe<User>;
  eventDate?: Maybe<EventDate>;
  id: Scalars['ID']['output'];
  /** Source of the issuance; null when the item is not issued. */
  issueSource?: Maybe<AssignedItemIssueSource>;
  /** Issuance timestamp (0035); null when the item is not issued. */
  issuedAt?: Maybe<Scalars['DateTime']['output']>;
  /** The user who issued the item, when the issuing actor was a user; else null. */
  issuedBy?: Maybe<User>;
  item: Item;
  /** Current reviewer note (spec 0032); cleared when a declined row returns to pending. */
  reviewNote?: Maybe<Scalars['String']['output']>;
  status: AssignedItemStatus;
  updatedAt: Scalars['DateTime']['output'];
};

/**
 * Source of an item issuance (0035). The MVP writes only INTERNAL (attendee-detail
 * issuing); CHECK_IN, PORTAL_DOWNLOAD, and BRIEFING_PAGE_DOWNLOAD are stored for
 * forward-compat and written by other surfaces.
 */
export type AssignedItemIssueSource =
  | 'BRIEFING_PAGE_DOWNLOAD'
  | 'CHECK_IN'
  | 'INTERNAL'
  | 'PORTAL_DOWNLOAD';

export type AssignedItemStatus =
  | 'APPROVED'
  | 'DECLINED'
  | 'PENDING'
  | 'REVOKED';

export type AssignmentMode =
  | 'DISABLED'
  | 'USE_TEMPLATE';

export type Attendee = {
  __typename?: 'Attendee';
  /**
   * Latest active (not-undone) check-in for this attendee, or null. Requires
   * checkin.view; resolves null for viewers without it.
   */
  activeCheckIn?: Maybe<CheckIn>;
  assignedItems: Array<AssignedItem>;
  /**
   * Personal external briefing page URL. Contains a bearer access key; expose only
   * to authenticated dashboard viewers who can read this attendee.
   */
  briefingUrl: Scalars['String']['output'];
  /**
   * All active (not-undone) check-ins — one per checked-in event date. Requires
   * checkin.view; resolves empty for viewers without it. Drives the per-date
   * check-in state on the live check-in surface.
   */
  checkIns: Array<CheckIn>;
  createdAt: Scalars['DateTime']['output'];
  customFieldValues: Array<AttendeeCustomFieldValue>;
  /**
   * Rendered display ID (code_prefix-displayNumber, e.g. CRW-42). Resolver-derived
   * from the attendee's current guestlist prefix and never stored.
   */
  displayId: Scalars['String']['output'];
  displayNumber: Scalars['Int']['output'];
  email?: Maybe<Scalars['String']['output']>;
  event: Event;
  /**
   * Event dates this attendee is expected/allowed to participate in, ordered by
   * (startsAt, name, id). Empty only for events that have no dates.
   */
  eventDates: Array<EventDate>;
  guestlist: Guestlist;
  id: Scalars['ID']['output'];
  /**
   * Derived lifecycle stage (see AttendeeLifecycleStage). Reflects only the signals
   * the viewer may see: check-in state requires checkin.view, issued state requires
   * item read.
   */
  lifecycleStage: AttendeeLifecycleStage;
  name: Scalars['String']['output'];
  relatedAttendees: Array<RelatedAttendee>;
  remarks: Array<AttendeeRemark>;
  /** Current reviewer note (spec 0032); cleared when a declined row returns to pending. */
  reviewNote?: Maybe<Scalars['String']['output']>;
  source: AttendeeSource;
  status: AttendeeStatus;
  updatedAt: Scalars['DateTime']['output'];
};

export type AttendeeConnection = {
  __typename?: 'AttendeeConnection';
  edges: Array<AttendeeEdge>;
  groupCounts: Array<AttendeeStatusCount>;
  pageInfo: PageInfo;
  totalCount: Scalars['Int']['output'];
};

export type AttendeeCustomFieldValue = {
  __typename?: 'AttendeeCustomFieldValue';
  customField: CustomField;
  id: Scalars['ID']['output'];
  value?: Maybe<Scalars['JSON']['output']>;
};

export type AttendeeCustomFieldValueInput = {
  customFieldId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['JSON']['input']>;
};

export type AttendeeEdge = {
  __typename?: 'AttendeeEdge';
  cursor: Scalars['String']['output'];
  node: Attendee;
};

/**
 * Derived attendee lifecycle stage (0035), computed server-side from status +
 * active check-in + the per-item issued tally so clients never re-implement
 * precedence: DECLINED > PENDING > CHECKED_IN > ISSUED (all issuable issued) >
 * APPROVED. Never a stored status.
 */
export type AttendeeLifecycleStage =
  | 'APPROVED'
  | 'CHECKED_IN'
  | 'DECLINED'
  | 'ISSUED'
  | 'PENDING';

export type AttendeeRemark = {
  __typename?: 'AttendeeRemark';
  body: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  createdBy?: Maybe<User>;
  /**
   * Free-text title / team of the remark author, read from their workspace
   * membership at read time (e.g. "Production"). Null when the author has no title
   * or is no longer a member. Internal-only, like the rest of the remark.
   */
  createdByTitle?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type AttendeeSource =
  | 'INTERNAL'
  | 'ORDER_PORTAL';

export type AttendeeStatus =
  | 'APPROVED'
  | 'DECLINED'
  | 'PENDING';

export type AttendeeStatusCount = {
  __typename?: 'AttendeeStatusCount';
  count: Scalars['Int']['output'];
  status: AttendeeStatus;
};

export type AttendeesFilter = {
  guestlistId?: InputMaybe<Scalars['ID']['input']>;
  includeDeleted?: InputMaybe<Scalars['Boolean']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<AttendeeStatus>;
};

export type AuthSessionInfo = {
  __typename?: 'AuthSessionInfo';
  city?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  expiresAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  ipAddress?: Maybe<Scalars['String']['output']>;
  isCurrent: Scalars['Boolean']['output'];
  userAgent?: Maybe<Scalars['String']['output']>;
};

export type BillingInterval =
  | 'MONTHLY'
  | 'YEARLY';

export type BillingPaymentMethod = {
  __typename?: 'BillingPaymentMethod';
  brand: Scalars['String']['output'];
  expMonth?: Maybe<Scalars['Int']['output']>;
  expYear?: Maybe<Scalars['Int']['output']>;
  last4: Scalars['String']['output'];
};

export type BillingPortalPayload = {
  __typename?: 'BillingPortalPayload';
  portalUrl: Scalars['String']['output'];
};

export type CancelEmailChangePayload = {
  __typename?: 'CancelEmailChangePayload';
  user: User;
};

export type ChangePasswordInput = {
  currentPassword: Scalars['String']['input'];
  newPassword: Scalars['String']['input'];
};

/** A check-in record (0035). Active while it has not been undone. */
export type CheckIn = {
  __typename?: 'CheckIn';
  checkedInAt: Scalars['DateTime']['output'];
  /** The user who performed the check-in, when the actor was a user; else null. */
  checkedInBy?: Maybe<User>;
  /** The event date selected at check-in, if any. */
  eventDate?: Maybe<EventDate>;
  id: Scalars['ID']['output'];
};

export type CheckInAttendeeInput = {
  /**
   * Optional event date this check-in is recorded against. When given, it must be
   * an event date of the attendee's own event.
   */
  eventDateId?: InputMaybe<Scalars['ID']['input']>;
};

/**
 * Filters the check-in roster by whether the attendee attends the active date.
 * Ignored when no active eventDateId is supplied (e.g. single-date events).
 */
export type CheckInDateScope =
  | 'ATTENDING'
  | 'EVERYONE'
  | 'NOT_ATTENDING';

export type CheckInRosterConnection = {
  __typename?: 'CheckInRosterConnection';
  edges: Array<CheckInRosterEdge>;
  facets: CheckInRosterFacets;
  pageInfo: PageInfo;
  /** Fully-filtered result count (all filters, including the segment dimensions). */
  totalCount: Scalars['Int']['output'];
};

export type CheckInRosterEdge = {
  __typename?: 'CheckInRosterEdge';
  cursor: Scalars['String']['output'];
  itemSummary: CheckInRosterItemSummary;
  node: Attendee;
  /** Count of non-deleted team remarks on this attendee. */
  remarkCount: Scalars['Int']['output'];
};

/**
 * Facet counts for the current filter context. Each segment facet excludes its own
 * dimension (the check-in-state facets ignore the active checkInState; the
 * attendance facets ignore dateScope). total is the base count excluding both
 * segment dimensions; the connection totalCount is the fully-filtered result.
 */
export type CheckInRosterFacets = {
  __typename?: 'CheckInRosterFacets';
  attending: Scalars['Int']['output'];
  checkedIn: Scalars['Int']['output'];
  issues: Scalars['Int']['output'];
  notAttending: Scalars['Int']['output'];
  notCheckedIn: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type CheckInRosterFilter = {
  checkInState?: InputMaybe<CheckInStateFilter>;
  dateScope?: InputMaybe<CheckInDateScope>;
  /** Active operational check-in date; scopes the attendance filter + item counts. */
  eventDateId?: InputMaybe<Scalars['ID']['input']>;
  guestlistId?: InputMaybe<Scalars['ID']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<AttendeeStatus>;
};

/** Per-row item issue progress for the active check-in date (server-derived counts). */
export type CheckInRosterItemSummary = {
  __typename?: 'CheckInRosterItemSummary';
  /** Active (pending + approved) assigned copies valid for the active date. */
  assigned: Scalars['Int']['output'];
  /** Approved copies not yet issued (the issue targets). */
  issuable: Scalars['Int']['output'];
  /** Approved copies already issued. */
  issued: Scalars['Int']['output'];
};

/** Filters the check-in roster by check-in state (scoped to the active date). */
export type CheckInStateFilter =
  | 'CHECKED_IN'
  | 'ISSUES'
  | 'NOT_CHECKED_IN';

export type CheckoutSessionPayload = {
  __typename?: 'CheckoutSessionPayload';
  checkoutUrl: Scalars['String']['output'];
};

export type ConfirmEmailChangePayload = {
  __typename?: 'ConfirmEmailChangePayload';
  user: User;
};

export type CreateAttendeeInput = {
  customFieldValues?: InputMaybe<Array<AttendeeCustomFieldValueInput>>;
  email?: InputMaybe<Scalars['String']['input']>;
  /**
   * Event dates the attendee attends. Required (at least one) when the event has
   * 2+ dates; auto-assigned for single-date events; omit/empty for date-less events.
   */
  eventDateIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  guestlistId: Scalars['ID']['input'];
  name: Scalars['String']['input'];
};

export type CreateAttendeeRemarkInput = {
  body: Scalars['String']['input'];
};

export type CreateCustomFieldInput = {
  defaultValue?: InputMaybe<Scalars['JSON']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  label: Scalars['String']['input'];
  options?: InputMaybe<Scalars['JSON']['input']>;
  portalEditable?: InputMaybe<Scalars['Boolean']['input']>;
  required?: InputMaybe<Scalars['Boolean']['input']>;
  sticky?: InputMaybe<Scalars['Boolean']['input']>;
  type: CustomFieldType;
};

export type CreateEventDateInput = {
  endsAt: Scalars['DateTime']['input'];
  isShowDay?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  startsAt: Scalars['DateTime']['input'];
};

export type CreateEventInput = {
  dates: Array<CreateEventSetupDateInput>;
  description?: InputMaybe<Scalars['String']['input']>;
  guestlists: Array<CreateEventSetupGuestlistInput>;
  items?: InputMaybe<Array<CreateEventSetupItemInput>>;
  location?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  slug?: InputMaybe<Scalars['String']['input']>;
  timezone: Scalars['String']['input'];
};

export type CreateEventSetupDateInput = {
  endsAt: Scalars['DateTime']['input'];
  isShowDay: Scalars['Boolean']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
  startsAt: Scalars['DateTime']['input'];
};

export type CreateEventSetupGuestlistInput = {
  color?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
};

export type CreateEventSetupItemInput = {
  appliesToMode: ItemAppliesToMode;
  assignmentScope?: InputMaybe<ItemAssignmentScope>;
  category: ItemCategory;
  color?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  eventDateIndices?: InputMaybe<Array<Scalars['Int']['input']>>;
  guestlistIndices?: InputMaybe<Array<Scalars['Int']['input']>>;
  icon?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  quantityLimit?: InputMaybe<Scalars['Int']['input']>;
  quantityLimitMode?: InputMaybe<ItemQuantityLimitMode>;
};

export type CreateFileUploadInput = {
  contentType: Scalars['String']['input'];
  eventId?: InputMaybe<Scalars['ID']['input']>;
  kind: FileKind;
  name: Scalars['String']['input'];
  sizeBytes: Scalars['Int']['input'];
  workspaceId?: InputMaybe<Scalars['ID']['input']>;
};

export type CreateFileUploadPayload = {
  __typename?: 'CreateFileUploadPayload';
  expiresAt: Scalars['DateTime']['output'];
  file: File;
  headers: Array<UploadHeader>;
  method: Scalars['String']['output'];
  uploadUrl: Scalars['String']['output'];
};

export type CreateGuestlistInput = {
  codePrefix?: InputMaybe<Scalars['String']['input']>;
  color?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  slug?: InputMaybe<Scalars['String']['input']>;
};

export type CreateItemInput = {
  appliesToMode: ItemAppliesToMode;
  assignmentScope?: InputMaybe<ItemAssignmentScope>;
  category: ItemCategory;
  color?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  eventDateIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  guestlistIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  icon?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  perDateLimits?: InputMaybe<Array<PerDateLimitInput>>;
  quantityLimit?: InputMaybe<Scalars['Int']['input']>;
  quantityLimitMode?: InputMaybe<ItemQuantityLimitMode>;
};

export type CreateOrderInput = {
  allowEditsAfterSubmit?: InputMaybe<Scalars['Boolean']['input']>;
  approvalMode?: InputMaybe<OrderApprovalMode>;
  deadlineAt?: InputMaybe<Scalars['DateTime']['input']>;
  instructions?: InputMaybe<Scalars['String']['input']>;
  maxAttendees?: InputMaybe<Scalars['Int']['input']>;
  partnerId: Scalars['ID']['input'];
};

export type CreatePartnerContactInput = {
  email?: InputMaybe<Scalars['String']['input']>;
  firstName: Scalars['String']['input'];
  isPrimary?: InputMaybe<Scalars['Boolean']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<Scalars['String']['input']>;
};

export type CreatePartnerInput = {
  emailDomain?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  notes?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  type: PartnerType;
  website?: InputMaybe<Scalars['String']['input']>;
};

export type CreateRoleInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  permissionKeys?: InputMaybe<Array<Scalars['String']['input']>>;
  scope: RoleScope;
};

export type CreateTemplateInput = {
  content?: InputMaybe<Scalars['JSON']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  styleConfiguration?: InputMaybe<Scalars['JSON']['input']>;
  /** Email subject (email types only); ignored/normalized to null for page/portal types. */
  subject?: InputMaybe<Scalars['String']['input']>;
  type: TemplateType;
};

export type CreateWorkspaceInput = {
  name: Scalars['String']['input'];
  slug?: InputMaybe<Scalars['String']['input']>;
};

export type CustomField = {
  __typename?: 'CustomField';
  createdAt: Scalars['DateTime']['output'];
  defaultValue?: Maybe<Scalars['JSON']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  guestlist: Guestlist;
  id: Scalars['ID']['output'];
  key: Scalars['String']['output'];
  label: Scalars['String']['output'];
  options?: Maybe<Scalars['JSON']['output']>;
  portalEditable: Scalars['Boolean']['output'];
  required: Scalars['Boolean']['output'];
  sortOrder: Scalars['Int']['output'];
  status: CustomFieldStatus;
  sticky: Scalars['Boolean']['output'];
  type: CustomFieldType;
  updatedAt: Scalars['DateTime']['output'];
};

export type CustomFieldStatus =
  | 'ACTIVE'
  | 'ARCHIVED';

export type CustomFieldType =
  | 'CHECKBOX'
  | 'DATE'
  | 'EMAIL'
  | 'LONG_TEXT'
  | 'MULTI_SELECT'
  | 'NUMBER'
  | 'PHONE'
  | 'SELECT'
  | 'TEXT';

export type CustomFieldsFilter = {
  includeArchived?: InputMaybe<Scalars['Boolean']['input']>;
  status?: InputMaybe<CustomFieldStatus>;
};

export type DeactivateWorkspaceInput = {
  reason?: InputMaybe<Scalars['String']['input']>;
};

export type DeactivateWorkspacePayload = {
  __typename?: 'DeactivateWorkspacePayload';
  workspace: Workspace;
};

/**
 * A pending account-email change for the currently signed-in user. Visible only
 * to the owner; pendingEmailChange returns null for every other caller.
 */
export type EmailChangeRequest = {
  __typename?: 'EmailChangeRequest';
  createdAt: Scalars['DateTime']['output'];
  expiresAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  newEmail: Scalars['String']['output'];
};

export type EmailPreference = {
  __typename?: 'EmailPreference';
  category: EmailPreferenceCategory;
  emailType: Scalars['String']['output'];
  enabled: Scalars['Boolean']['output'];
  mandatory: Scalars['Boolean']['output'];
};

export type EmailPreferenceCategory =
  | 'BILLING'
  | 'PRODUCT'
  | 'SECURITY'
  | 'WORKSPACE';

export type EmailPreferenceInput = {
  emailType: Scalars['String']['input'];
  enabled: Scalars['Boolean']['input'];
};

export type Event = {
  __typename?: 'Event';
  archivedAt?: Maybe<Scalars['DateTime']['output']>;
  /**
   * Total non-deleted attendees on the event across all statuses, for list
   * summaries. Null when the viewer lacks attendee.view on the event.
   */
  attendeeCount?: Maybe<Scalars['Int']['output']>;
  attendees: AttendeeConnection;
  /**
   * Server-filtered, cursor-paginated attendee roster for the live check-in
   * surface (0035). Requires checkin.view permission.
   */
  checkInRoster: CheckInRosterConnection;
  createdAt: Scalars['DateTime']['output'];
  dates: Array<EventDate>;
  /**
   * Set when the event is soft-deleted. Exposed so consumers (e.g. invitation
   * event-grant classifiers) can render a stale state when an event grant
   * references a now-deleted event.
   */
  deletedAt?: Maybe<Scalars['DateTime']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  image?: Maybe<File>;
  items: Array<Item>;
  location?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  permissions: Array<Scalars['String']['output']>;
  scheduleState?: Maybe<EventScheduleState>;
  slug: Scalars['String']['output'];
  status: EventStatus;
  templates: Array<Template>;
  timezone: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
  workspace: Workspace;
};


export type EventAttendeesArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  filter?: InputMaybe<AttendeesFilter>;
  first?: InputMaybe<Scalars['Int']['input']>;
};


export type EventCheckInRosterArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  filter?: InputMaybe<CheckInRosterFilter>;
  first?: InputMaybe<Scalars['Int']['input']>;
};


export type EventItemsArgs = {
  filter?: InputMaybe<ItemsFilter>;
};


export type EventTemplatesArgs = {
  filter?: InputMaybe<TemplatesFilter>;
};

export type EventAccessSummary = {
  __typename?: 'EventAccessSummary';
  allEvents: Scalars['Boolean']['output'];
  specificEventCount: Scalars['Int']['output'];
};

export type EventDate = {
  __typename?: 'EventDate';
  endsAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  isShowDay: Scalars['Boolean']['output'];
  name?: Maybe<Scalars['String']['output']>;
  startsAt: Scalars['DateTime']['output'];
};

export type EventMemberOption = {
  __typename?: 'EventMemberOption';
  id: Scalars['ID']['output'];
  user: User;
};

export type EventMembership = {
  __typename?: 'EventMembership';
  createdAt: Scalars['DateTime']['output'];
  createdBy?: Maybe<User>;
  event: Event;
  id: Scalars['ID']['output'];
  role: Role;
  updatedAt: Scalars['DateTime']['output'];
  workspace: Workspace;
  workspaceMember: WorkspaceMember;
};

export type EventMembershipConnection = {
  __typename?: 'EventMembershipConnection';
  edges: Array<EventMembershipEdge>;
  pageInfo: PageInfo;
  totalCount: Scalars['Int']['output'];
};

export type EventMembershipEdge = {
  __typename?: 'EventMembershipEdge';
  cursor: Scalars['String']['output'];
  node: EventMembership;
};

export type EventMembershipFilter = {
  eventId?: InputMaybe<Scalars['ID']['input']>;
  memberId?: InputMaybe<Scalars['ID']['input']>;
};

export type EventRoleOption = {
  __typename?: 'EventRoleOption';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  isSystem: Scalars['Boolean']['output'];
  key?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
};

export type EventScheduleState =
  | 'CURRENT'
  | 'PAST'
  | 'UPCOMING';

export type EventStatus =
  | 'ACTIVE'
  | 'ARCHIVED'
  | 'DRAFT';

export type EventsConnection = {
  __typename?: 'EventsConnection';
  edges: Array<EventsEdge>;
  pageInfo: PageInfo;
  totalCount: Scalars['Int']['output'];
};

export type EventsEdge = {
  __typename?: 'EventsEdge';
  cursor: Scalars['String']['output'];
  node: Event;
};

/**
 * At most one of status and scheduleState may be set per request. Setting both
 * is rejected with extensions.code INVALID_FILTER. When scheduleState is set,
 * the resolver server-side forces status = ACTIVE.
 */
export type EventsFilter = {
  scheduleState?: InputMaybe<EventScheduleState>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<EventStatus>;
};

export type EventsSort = {
  direction: SortDirection;
  field: EventsSortField;
};

export type EventsSortField =
  | 'DATE'
  | 'UPDATED';

export type File = {
  __typename?: 'File';
  completedAt?: Maybe<Scalars['DateTime']['output']>;
  createdAt: Scalars['DateTime']['output'];
  deletedAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['ID']['output'];
  kind: FileKind;
  mimeType?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  sizeBytes?: Maybe<Scalars['Int']['output']>;
  status: FileStatus;
  updatedAt: Scalars['DateTime']['output'];
  url?: Maybe<Scalars['String']['output']>;
};

export type FileKind =
  | 'EVENT_IMAGE'
  | 'TEMPLATE_MEDIA'
  | 'USER_AVATAR'
  | 'WORKSPACE_LOGO';

export type FileStatus =
  | 'FAILED'
  | 'PENDING'
  | 'UPLOADED';

export type GoogleIdentity = {
  __typename?: 'GoogleIdentity';
  email: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  linkedAt: Scalars['DateTime']['output'];
};

export type GrantEventMembershipInput = {
  eventId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
  workspaceMembershipId: Scalars['ID']['input'];
};

export type Guestlist = {
  __typename?: 'Guestlist';
  /** Count of non-deleted attendees in this guestlist (all statuses). Requires attendee.view. */
  attendeeCount: Scalars['Int']['output'];
  codePrefix: Scalars['String']['output'];
  color?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  customFields: Array<CustomField>;
  description?: Maybe<Scalars['String']['output']>;
  event: Event;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  sortOrder: Scalars['Int']['output'];
  status: GuestlistStatus;
  updatedAt: Scalars['DateTime']['output'];
};


export type GuestlistCustomFieldsArgs = {
  filter?: InputMaybe<CustomFieldsFilter>;
};

export type GuestlistStatus =
  | 'ACTIVE'
  | 'ARCHIVED';

export type GuestlistsFilter = {
  includeArchived?: InputMaybe<Scalars['Boolean']['input']>;
  status?: InputMaybe<GuestlistStatus>;
};

export type InvitationUser = {
  __typename?: 'InvitationUser';
  firstName?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  lastName?: Maybe<Scalars['String']['output']>;
};

export type InvitationWorkspace = {
  __typename?: 'InvitationWorkspace';
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
};

export type InviteWorkspaceMemberEventGrantInput = {
  eventId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type InviteWorkspaceMemberInput = {
  email: Scalars['String']['input'];
  eventGrants?: InputMaybe<Array<InviteWorkspaceMemberEventGrantInput>>;
  roleId: Scalars['ID']['input'];
};

export type InviteWorkspaceMemberPayload = {
  __typename?: 'InviteWorkspaceMemberPayload';
  emailSent: Scalars['Boolean']['output'];
  invitation: WorkspaceInvitation;
};

export type Invoice = {
  __typename?: 'Invoice';
  amountDueCents: Scalars['Int']['output'];
  createdAt: Scalars['DateTime']['output'];
  currency: Scalars['String']['output'];
  hostedInvoiceUrl?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  invoicePdfUrl?: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
};

export type InvoiceConnection = {
  __typename?: 'InvoiceConnection';
  edges: Array<InvoiceEdge>;
  pageInfo: PageInfo;
};

export type InvoiceEdge = {
  __typename?: 'InvoiceEdge';
  cursor: Scalars['String']['output'];
  node: Invoice;
};

export type Item = {
  __typename?: 'Item';
  appliesToMode: ItemAppliesToMode;
  assignmentScope: ItemAssignmentScope;
  category: ItemCategory;
  color?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  dateLimits: Array<ItemDateLimit>;
  dates: Array<EventDate>;
  description?: Maybe<Scalars['String']['output']>;
  event: Event;
  icon?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  quantityLimit?: Maybe<Scalars['Int']['output']>;
  quantityLimitMode: ItemQuantityLimitMode;
  sortOrder: Scalars['Int']['output'];
  status: ItemStatus;
  targetGuestlists: Array<Guestlist>;
  updatedAt: Scalars['DateTime']['output'];
};

export type ItemAppliesToMode =
  | 'NOT_DATE_SPECIFIC'
  | 'SPECIFIC_DATES';

export type ItemAssignmentScope =
  | 'ATTENDEES'
  | 'ATTENDEES_AND_ORDERS'
  | 'OPERATIONAL'
  | 'ORDERS';

export type ItemCategory =
  | 'ACCESS'
  | 'EQUIPMENT'
  | 'LOGISTICS'
  | 'MERCH'
  | 'OTHER'
  | 'VOUCHER';

export type ItemDateLimit = {
  __typename?: 'ItemDateLimit';
  eventDate: EventDate;
  limit: Scalars['Int']['output'];
};

export type ItemQuantityLimitMode =
  | 'PER_DATE'
  | 'TOTAL'
  | 'UNLIMITED';

export type ItemRequestScope =
  | 'ATTENDEE'
  | 'ORDER';

export type ItemStatus =
  | 'ACTIVE'
  | 'ARCHIVED';

export type ItemsFilter = {
  includeArchived?: InputMaybe<Scalars['Boolean']['input']>;
  status?: InputMaybe<ItemStatus>;
};

export type Language =
  | 'EN';

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type Mutation = {
  __typename?: 'Mutation';
  acceptWorkspaceInvitation: WorkspaceMembership;
  activateEvent: Event;
  addRelatedAttendee: Attendee;
  approveAssignedItems: Attendee;
  /**
   * Approves the attendee. With includeItems, also approves all their pending
   * assigned items in the same transaction (requires item.approve).
   */
  approveAttendee: Attendee;
  /** Strict approve: rejected while any child row is pending (spec 0032 D5). */
  approveOrder: Order;
  /** Approves order item-request rows (both scopes). Requires item.approve. */
  approveOrderItemRequests: Order;
  archiveCustomField: CustomField;
  archiveEvent: Event;
  archiveGuestlist: Guestlist;
  archiveItem: Item;
  archivePartner: Partner;
  archivePartnerContact: PartnerContact;
  archiveTemplate: Template;
  assignItem: Attendee;
  /**
   * Cancels the active pending email-change for the signed-in user. No-op when
   * none exists.
   */
  cancelEmailChange: CancelEmailChangePayload;
  /**
   * Cancels a pending email-change via the link delivered to the old email.
   * Public (token-proven). Does not touch sessions or cookies.
   */
  cancelEmailChangeByToken: SuccessResponse;
  cancelWorkspaceSubscription: WorkspaceBilling;
  changeAttendeeGuestlist: Attendee;
  changePassword: SuccessResponse;
  changeWorkspaceSubscriptionPlan: WorkspaceBilling;
  checkInAttendee: Attendee;
  /** Removes a slot's assignment; returns true when a row was deleted. */
  clearTemplateAssignment: Scalars['Boolean']['output'];
  closeOrder: Order;
  completeFileUpload: File;
  /**
   * Completes an email change. Public (token-proven). Revokes all sessions and
   * clears auth cookies on success; the caller must sign in again with the
   * new email.
   */
  confirmEmailChange: ConfirmEmailChangePayload;
  createAttendee: Attendee;
  createAttendeeRemark: Attendee;
  createCustomField: CustomField;
  createEvent: Event;
  createEventDate: EventDate;
  createFileUpload: CreateFileUploadPayload;
  createGuestlist: Guestlist;
  createItem: Item;
  createOrder: Order;
  createPartner: Partner;
  createPartnerContact: PartnerContact;
  createRole: Role;
  createTemplate: Template;
  createWorkspace: Workspace;
  deactivateWorkspace: DeactivateWorkspacePayload;
  declineAssignedItems: Attendee;
  /**
   * Declines the attendee. With includeItems, also declines all their pending
   * assigned items in the same transaction (requires item.approve). Approved,
   * issued, and revoked items are never touched.
   */
  declineAttendee: Attendee;
  declineOrder: Order;
  /** Declines order item-request rows with an optional current reviewer note. Requires item.approve. */
  declineOrderItemRequests: Order;
  deleteAttendee: Attendee;
  deleteAttendeeRemark: Attendee;
  deleteEvent: Event;
  deleteFile: File;
  /** Draft-only soft delete; frees the plan-limit slot. */
  deleteOrder: Scalars['Boolean']['output'];
  deleteRole: Role;
  disconnectGoogleIdentity: User;
  grantEventMembership: EventMembership;
  inviteWorkspaceMember: InviteWorkspaceMemberPayload;
  issueAssignedItem: Attendee;
  issueAssignedItems: Attendee;
  leaveWorkspace: SuccessResponse;
  login: SuccessResponse;
  logout: SuccessResponse;
  openWorkspaceBillingPortal: BillingPortalPayload;
  reactivateWorkspaceSubscription: WorkspaceBilling;
  /** Replaces the access key — invalidates all previously shared links and re-activates the portal. */
  regenerateOrderAccessKey: Order;
  register: SuccessResponse;
  removeAssignedItem: Attendee;
  removeEventDate: Scalars['ID']['output'];
  removeRelatedAttendee: Attendee;
  removeWorkspaceMember: WorkspaceMember;
  /** Back to sent; child statuses are not wiped. Never available from closed. */
  reopenOrder: Order;
  reorderCustomFields: Array<CustomField>;
  reorderGuestlists: Array<Guestlist>;
  reorderItems: Array<Item>;
  /**
   * Starts an account-email-change flow. Requires authentication. Sends a
   * verification link to the new email and a security notification to the old
   * email. Rejects when the new email is already in use or rate limits are hit.
   */
  requestEmailChange: RequestEmailChangePayload;
  requestEmailVerification: SuccessResponse;
  requestOrderChanges: Order;
  requestPasswordReset: SuccessResponse;
  /** Re-sends the portal invite to one order contact (later-added contacts). Requires order.portal.manage. */
  resendOrderInvite: Order;
  resetPassword: SuccessResponse;
  restoreAssignedItems: Attendee;
  restoreAttendee: Attendee;
  restoreCustomField: CustomField;
  restoreEvent: Event;
  restoreGuestlist: Guestlist;
  restoreItem: Item;
  /** Restores revoked order item-request rows back to pending review. Requires item.approve. */
  restoreOrderItemRequests: Order;
  restorePartner: Partner;
  restorePartnerContact: PartnerContact;
  restoreRole: Role;
  restoreTemplate: Template;
  restoreWorkspace: RestoreWorkspacePayload;
  /** Returns the portal URL once per call; records order.portal_link_copied. */
  revealOrderPortalLink: RevealOrderPortalLinkPayload;
  revokeAllOtherSessions: RevokeAllOtherSessionsPayload;
  revokeAssignedItems: Attendee;
  revokeEventMembership: Scalars['ID']['output'];
  /** Revokes approved order item-request rows. Requires item.approve. */
  revokeOrderItemRequests: Order;
  /** Sets portal_active = false without changing the key. */
  revokeOrderPortal: Order;
  revokeSession: RevokeSessionPayload;
  revokeWorkspaceInvitation: WorkspaceInvitation;
  /** Render and queue an attendee email template for delivery to one attendee (internal). */
  sendAttendeeTemplateEmail: SendAttendeeTemplateEmailResult;
  /** draft → sent: validates contacts/template/coverage, generates the access key, snapshots contacts, enqueues the invite. */
  sendOrder: Order;
  setAttendeeCustomFieldValues: Attendee;
  setEventImage: Event;
  setPrimaryPartnerContact: PartnerContact;
  setTemplateAssignment: TemplateAssignment;
  setUserAvatar: User;
  setWorkspaceLogo: Workspace;
  startWorkspaceCheckout: CheckoutSessionPayload;
  transferWorkspaceOwnership: TransferWorkspaceOwnershipPayload;
  /**
   * Undoes the attendee's active check-in for the given event date (omit for the
   * date-less check-in). Other dates' check-ins are untouched.
   */
  undoAttendeeCheckIn: Attendee;
  undoIssueAssignedItem: Attendee;
  undoIssueAssignedItems: Attendee;
  updateAttendee: Attendee;
  updateAttendeeRemark: Attendee;
  updateCustomField: CustomField;
  updateEmailPreferences: Array<EmailPreference>;
  updateEvent: Event;
  updateEventDate: EventDate;
  updateGuestlist: Guestlist;
  updateItem: Item;
  updateMe: User;
  updateOrder: Order;
  updatePartner: Partner;
  updatePartnerContact: PartnerContact;
  updateRole: Role;
  updateRolePermissions: Role;
  updateTemplate: Template;
  updateWorkspace: Workspace;
  updateWorkspaceMember: WorkspaceMember;
  updateWorkspaceMemberRole: WorkspaceMember;
  verifyEmail: VerifyEmailPayload;
};


export type MutationAcceptWorkspaceInvitationArgs = {
  input: AcceptWorkspaceInvitationInput;
};


export type MutationActivateEventArgs = {
  eventId: Scalars['ID']['input'];
};


export type MutationAddRelatedAttendeeArgs = {
  attendeeId: Scalars['ID']['input'];
  input: AddRelatedAttendeeInput;
};


export type MutationApproveAssignedItemsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
};


export type MutationApproveAttendeeArgs = {
  attendeeId: Scalars['ID']['input'];
  includeItems?: InputMaybe<Scalars['Boolean']['input']>;
};


export type MutationApproveOrderArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationApproveOrderItemRequestsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
  orderId: Scalars['ID']['input'];
};


export type MutationArchiveCustomFieldArgs = {
  customFieldId: Scalars['ID']['input'];
};


export type MutationArchiveEventArgs = {
  eventId: Scalars['ID']['input'];
};


export type MutationArchiveGuestlistArgs = {
  guestlistId: Scalars['ID']['input'];
};


export type MutationArchiveItemArgs = {
  itemId: Scalars['ID']['input'];
};


export type MutationArchivePartnerArgs = {
  partnerId: Scalars['ID']['input'];
};


export type MutationArchivePartnerContactArgs = {
  contactId: Scalars['ID']['input'];
};


export type MutationArchiveTemplateArgs = {
  templateId: Scalars['ID']['input'];
};


export type MutationAssignItemArgs = {
  attendeeId: Scalars['ID']['input'];
  input: AssignItemInput;
};


export type MutationCancelEmailChangeByTokenArgs = {
  token: Scalars['String']['input'];
};


export type MutationCancelWorkspaceSubscriptionArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type MutationChangeAttendeeGuestlistArgs = {
  attendeeId: Scalars['ID']['input'];
  guestlistId: Scalars['ID']['input'];
};


export type MutationChangePasswordArgs = {
  input: ChangePasswordInput;
};


export type MutationChangeWorkspaceSubscriptionPlanArgs = {
  interval: BillingInterval;
  planKey: PlanKey;
  workspaceId: Scalars['ID']['input'];
};


export type MutationCheckInAttendeeArgs = {
  attendeeId: Scalars['ID']['input'];
  input: CheckInAttendeeInput;
};


export type MutationClearTemplateAssignmentArgs = {
  eventId: Scalars['ID']['input'];
  guestlistId?: InputMaybe<Scalars['ID']['input']>;
  segmentId?: InputMaybe<Scalars['ID']['input']>;
  templateType: TemplateType;
};


export type MutationCloseOrderArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationCompleteFileUploadArgs = {
  fileId: Scalars['ID']['input'];
};


export type MutationConfirmEmailChangeArgs = {
  token: Scalars['String']['input'];
};


export type MutationCreateAttendeeArgs = {
  eventId: Scalars['ID']['input'];
  input: CreateAttendeeInput;
};


export type MutationCreateAttendeeRemarkArgs = {
  attendeeId: Scalars['ID']['input'];
  input: CreateAttendeeRemarkInput;
};


export type MutationCreateCustomFieldArgs = {
  guestlistId: Scalars['ID']['input'];
  input: CreateCustomFieldInput;
};


export type MutationCreateEventArgs = {
  input: CreateEventInput;
  workspaceId: Scalars['ID']['input'];
};


export type MutationCreateEventDateArgs = {
  eventId: Scalars['ID']['input'];
  input: CreateEventDateInput;
};


export type MutationCreateFileUploadArgs = {
  input: CreateFileUploadInput;
};


export type MutationCreateGuestlistArgs = {
  eventId: Scalars['ID']['input'];
  input: CreateGuestlistInput;
};


export type MutationCreateItemArgs = {
  eventId: Scalars['ID']['input'];
  input: CreateItemInput;
};


export type MutationCreateOrderArgs = {
  eventId: Scalars['ID']['input'];
  input: CreateOrderInput;
};


export type MutationCreatePartnerArgs = {
  input: CreatePartnerInput;
  workspaceId: Scalars['ID']['input'];
};


export type MutationCreatePartnerContactArgs = {
  input: CreatePartnerContactInput;
  partnerId: Scalars['ID']['input'];
};


export type MutationCreateRoleArgs = {
  input: CreateRoleInput;
  workspaceId: Scalars['ID']['input'];
};


export type MutationCreateTemplateArgs = {
  eventId: Scalars['ID']['input'];
  input: CreateTemplateInput;
};


export type MutationCreateWorkspaceArgs = {
  input: CreateWorkspaceInput;
};


export type MutationDeactivateWorkspaceArgs = {
  input?: InputMaybe<DeactivateWorkspaceInput>;
  workspaceId: Scalars['ID']['input'];
};


export type MutationDeclineAssignedItemsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
  reviewNote?: InputMaybe<Scalars['String']['input']>;
};


export type MutationDeclineAttendeeArgs = {
  attendeeId: Scalars['ID']['input'];
  includeItems?: InputMaybe<Scalars['Boolean']['input']>;
  reviewNote?: InputMaybe<Scalars['String']['input']>;
};


export type MutationDeclineOrderArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationDeclineOrderItemRequestsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
  orderId: Scalars['ID']['input'];
  reviewNote?: InputMaybe<Scalars['String']['input']>;
};


export type MutationDeleteAttendeeArgs = {
  attendeeId: Scalars['ID']['input'];
};


export type MutationDeleteAttendeeRemarkArgs = {
  remarkId: Scalars['ID']['input'];
};


export type MutationDeleteEventArgs = {
  eventId: Scalars['ID']['input'];
};


export type MutationDeleteFileArgs = {
  fileId: Scalars['ID']['input'];
};


export type MutationDeleteOrderArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationDeleteRoleArgs = {
  roleId: Scalars['ID']['input'];
};


export type MutationGrantEventMembershipArgs = {
  input: GrantEventMembershipInput;
};


export type MutationInviteWorkspaceMemberArgs = {
  input: InviteWorkspaceMemberInput;
  workspaceId: Scalars['ID']['input'];
};


export type MutationIssueAssignedItemArgs = {
  assignedItemId: Scalars['ID']['input'];
};


export type MutationIssueAssignedItemsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
};


export type MutationLeaveWorkspaceArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationOpenWorkspaceBillingPortalArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type MutationReactivateWorkspaceSubscriptionArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type MutationRegenerateOrderAccessKeyArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationRegisterArgs = {
  input: RegisterInput;
};


export type MutationRemoveAssignedItemArgs = {
  assignedItemId: Scalars['ID']['input'];
};


export type MutationRemoveEventDateArgs = {
  eventDateId: Scalars['ID']['input'];
};


export type MutationRemoveRelatedAttendeeArgs = {
  attendeeId: Scalars['ID']['input'];
  relatedAttendeeId: Scalars['ID']['input'];
};


export type MutationRemoveWorkspaceMemberArgs = {
  memberId: Scalars['ID']['input'];
};


export type MutationReopenOrderArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationReorderCustomFieldsArgs = {
  guestlistId: Scalars['ID']['input'];
  input: ReorderCustomFieldsInput;
};


export type MutationReorderGuestlistsArgs = {
  eventId: Scalars['ID']['input'];
  input: ReorderGuestlistsInput;
};


export type MutationReorderItemsArgs = {
  eventId: Scalars['ID']['input'];
  input: ReorderItemsInput;
};


export type MutationRequestEmailChangeArgs = {
  newEmail: Scalars['String']['input'];
};


export type MutationRequestOrderChangesArgs = {
  input: RequestOrderChangesInput;
  orderId: Scalars['ID']['input'];
};


export type MutationRequestPasswordResetArgs = {
  input: RequestPasswordResetInput;
};


export type MutationResendOrderInviteArgs = {
  orderContactId: Scalars['ID']['input'];
  orderId: Scalars['ID']['input'];
};


export type MutationResetPasswordArgs = {
  input: ResetPasswordInput;
};


export type MutationRestoreAssignedItemsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
};


export type MutationRestoreAttendeeArgs = {
  attendeeId: Scalars['ID']['input'];
};


export type MutationRestoreCustomFieldArgs = {
  customFieldId: Scalars['ID']['input'];
};


export type MutationRestoreEventArgs = {
  eventId: Scalars['ID']['input'];
};


export type MutationRestoreGuestlistArgs = {
  guestlistId: Scalars['ID']['input'];
};


export type MutationRestoreItemArgs = {
  itemId: Scalars['ID']['input'];
};


export type MutationRestoreOrderItemRequestsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
  orderId: Scalars['ID']['input'];
};


export type MutationRestorePartnerArgs = {
  partnerId: Scalars['ID']['input'];
};


export type MutationRestorePartnerContactArgs = {
  contactId: Scalars['ID']['input'];
};


export type MutationRestoreRoleArgs = {
  roleId: Scalars['ID']['input'];
};


export type MutationRestoreTemplateArgs = {
  templateId: Scalars['ID']['input'];
};


export type MutationRestoreWorkspaceArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type MutationRevealOrderPortalLinkArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationRevokeAssignedItemsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
};


export type MutationRevokeEventMembershipArgs = {
  eventMembershipId: Scalars['ID']['input'];
};


export type MutationRevokeOrderItemRequestsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
  orderId: Scalars['ID']['input'];
};


export type MutationRevokeOrderPortalArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationRevokeSessionArgs = {
  sessionId: Scalars['ID']['input'];
};


export type MutationRevokeWorkspaceInvitationArgs = {
  invitationId: Scalars['ID']['input'];
};


export type MutationSendAttendeeTemplateEmailArgs = {
  attendeeId: Scalars['ID']['input'];
  templateId: Scalars['ID']['input'];
};


export type MutationSendOrderArgs = {
  orderId: Scalars['ID']['input'];
};


export type MutationSetAttendeeCustomFieldValuesArgs = {
  attendeeId: Scalars['ID']['input'];
  input: SetAttendeeCustomFieldValuesInput;
};


export type MutationSetEventImageArgs = {
  eventId: Scalars['ID']['input'];
  fileId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationSetPrimaryPartnerContactArgs = {
  contactId: Scalars['ID']['input'];
};


export type MutationSetTemplateAssignmentArgs = {
  eventId: Scalars['ID']['input'];
  input: SetTemplateAssignmentInput;
};


export type MutationSetUserAvatarArgs = {
  fileId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationSetWorkspaceLogoArgs = {
  fileId?: InputMaybe<Scalars['ID']['input']>;
  workspaceId: Scalars['ID']['input'];
};


export type MutationStartWorkspaceCheckoutArgs = {
  interval: BillingInterval;
  planKey: PlanKey;
  workspaceId: Scalars['ID']['input'];
};


export type MutationTransferWorkspaceOwnershipArgs = {
  demoteCallerToRoleId: Scalars['ID']['input'];
  targetMembershipId: Scalars['ID']['input'];
  workspaceId: Scalars['ID']['input'];
};


export type MutationUndoAttendeeCheckInArgs = {
  attendeeId: Scalars['ID']['input'];
  eventDateId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationUndoIssueAssignedItemArgs = {
  assignedItemId: Scalars['ID']['input'];
};


export type MutationUndoIssueAssignedItemsArgs = {
  assignedItemIds: Array<Scalars['ID']['input']>;
};


export type MutationUpdateAttendeeArgs = {
  attendeeId: Scalars['ID']['input'];
  input: UpdateAttendeeInput;
};


export type MutationUpdateAttendeeRemarkArgs = {
  input: UpdateAttendeeRemarkInput;
  remarkId: Scalars['ID']['input'];
};


export type MutationUpdateCustomFieldArgs = {
  customFieldId: Scalars['ID']['input'];
  input: UpdateCustomFieldInput;
};


export type MutationUpdateEmailPreferencesArgs = {
  input: UpdateEmailPreferencesInput;
};


export type MutationUpdateEventArgs = {
  eventId: Scalars['ID']['input'];
  input: UpdateEventInput;
};


export type MutationUpdateEventDateArgs = {
  eventDateId: Scalars['ID']['input'];
  input: UpdateEventDateInput;
};


export type MutationUpdateGuestlistArgs = {
  guestlistId: Scalars['ID']['input'];
  input: UpdateGuestlistInput;
};


export type MutationUpdateItemArgs = {
  input: UpdateItemInput;
  itemId: Scalars['ID']['input'];
};


export type MutationUpdateMeArgs = {
  input: UpdateMeInput;
};


export type MutationUpdateOrderArgs = {
  input: UpdateOrderInput;
  orderId: Scalars['ID']['input'];
};


export type MutationUpdatePartnerArgs = {
  input: UpdatePartnerInput;
  partnerId: Scalars['ID']['input'];
};


export type MutationUpdatePartnerContactArgs = {
  contactId: Scalars['ID']['input'];
  input: UpdatePartnerContactInput;
};


export type MutationUpdateRoleArgs = {
  input: UpdateRoleInput;
  roleId: Scalars['ID']['input'];
};


export type MutationUpdateRolePermissionsArgs = {
  permissionKeys: Array<Scalars['String']['input']>;
  roleId: Scalars['ID']['input'];
};


export type MutationUpdateTemplateArgs = {
  input: UpdateTemplateInput;
  templateId: Scalars['ID']['input'];
};


export type MutationUpdateWorkspaceArgs = {
  input: UpdateWorkspaceInput;
  workspaceId: Scalars['ID']['input'];
};


export type MutationUpdateWorkspaceMemberArgs = {
  input: UpdateWorkspaceMemberInput;
  memberId: Scalars['ID']['input'];
};


export type MutationUpdateWorkspaceMemberRoleArgs = {
  memberId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};


export type MutationVerifyEmailArgs = {
  token: Scalars['String']['input'];
};

/**
 * A controlled, event-specific request to one workspace partner (spec 0032).
 * The portal access key is a bearer secret and is never projected here — the
 * only way to obtain the portal URL is the explicit revealOrderPortalLink
 * mutation.
 */
export type Order = {
  __typename?: 'Order';
  allowEditsAfterSubmit: Scalars['Boolean']['output'];
  approvalMode: OrderApprovalMode;
  approvedAt?: Maybe<Scalars['DateTime']['output']>;
  /** The order's attendee rows (portal-submitted crew). Requires attendee.view. */
  attendees: Array<Attendee>;
  badges: OrderDerivedBadges;
  changesRequestedMessage?: Maybe<Scalars['String']['output']>;
  closedAt?: Maybe<Scalars['DateTime']['output']>;
  contacts: Array<OrderContact>;
  createdAt: Scalars['DateTime']['output'];
  deadlineAt?: Maybe<Scalars['DateTime']['output']>;
  declinedAt?: Maybe<Scalars['DateTime']['output']>;
  /** Rendered ORD-N code; derived, never stored. */
  displayCode: Scalars['String']['output'];
  displayNumber: Scalars['Int']['output'];
  event: Event;
  /** Guestlists the partner may submit attendees into. */
  guestlistAccess: Array<Guestlist>;
  id: Scalars['ID']['output'];
  instructions?: Maybe<Scalars['String']['output']>;
  itemAllocations: Array<OrderItemAllocation>;
  /** The order's item request rows in one scope, with attendee refs for grouping. Requires item.view. */
  itemRequests: Array<OrderItemRequest>;
  maxAttendees?: Maybe<Scalars['Int']['output']>;
  partner: Partner;
  pendingCounts: OrderPendingCounts;
  portalActive: Scalars['Boolean']['output'];
  portalLastOpenedAt?: Maybe<Scalars['DateTime']['output']>;
  portalTemplate?: Maybe<Template>;
  status: OrderStatus;
  submittedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt: Scalars['DateTime']['output'];
};


/**
 * A controlled, event-specific request to one workspace partner (spec 0032).
 * The portal access key is a bearer secret and is never projected here — the
 * only way to obtain the portal URL is the explicit revealOrderPortalLink
 * mutation.
 */
export type OrderItemRequestsArgs = {
  scope: ItemRequestScope;
};

/**
 * Per-allocation usage counters. Pending + approved rows consume capacity;
 * declined, revoked, and removed rows free it (spec 0032 counting rule).
 */
export type OrderAllocationCounters = {
  __typename?: 'OrderAllocationCounters';
  approved: Scalars['Int']['output'];
  pending: Scalars['Int']['output'];
  remaining: Scalars['Int']['output'];
  requested: Scalars['Int']['output'];
};

export type OrderApprovalMode =
  | 'AUTO_APPROVAL'
  | 'MANUAL_REVIEW';

/** A partner-contact recipient selection with its point-in-time send snapshot. */
export type OrderContact = {
  __typename?: 'OrderContact';
  id: Scalars['ID']['output'];
  inviteSentAt?: Maybe<Scalars['DateTime']['output']>;
  isPrimary: Scalars['Boolean']['output'];
  partnerContactId: Scalars['ID']['output'];
  recipientEmail?: Maybe<Scalars['String']['output']>;
  recipientName: Scalars['String']['output'];
};

/** Derived read-time states (never stored; spec 0032 D4). */
export type OrderDerivedBadges = {
  __typename?: 'OrderDerivedBadges';
  hasDeclinedRows: Scalars['Boolean']['output'];
  locked: Scalars['Boolean']['output'];
  needsPartnerChanges: Scalars['Boolean']['output'];
  overdue: Scalars['Boolean']['output'];
  partiallyApproved: Scalars['Boolean']['output'];
  pendingReview: Scalars['Boolean']['output'];
  portalOpened: Scalars['Boolean']['output'];
};

export type OrderItemAllocation = {
  __typename?: 'OrderItemAllocation';
  counters: OrderAllocationCounters;
  eventDate?: Maybe<EventDate>;
  id: Scalars['ID']['output'];
  item: Item;
  limit: Scalars['Int']['output'];
  scope: ItemRequestScope;
};

export type OrderItemAllocationInput = {
  eventDateId?: InputMaybe<Scalars['ID']['input']>;
  itemId: Scalars['ID']['input'];
  limit: Scalars['Int']['input'];
  scope: ItemRequestScope;
};

/** One item request row in an order review queue. */
export type OrderItemRequest = {
  __typename?: 'OrderItemRequest';
  assignedItem: AssignedItem;
  /** Set for scope=ATTENDEE rows; null for order-level rows. */
  attendee?: Maybe<Attendee>;
  scope: ItemRequestScope;
};

export type OrderPendingCounts = {
  __typename?: 'OrderPendingCounts';
  pendingAttendeeItems: Scalars['Int']['output'];
  pendingAttendees: Scalars['Int']['output'];
  pendingOrderItems: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type OrderReviewRowInput = {
  id: Scalars['ID']['input'];
  reviewNote?: InputMaybe<Scalars['String']['input']>;
};

export type OrderStatus =
  | 'APPROVED'
  | 'CHANGES_REQUESTED'
  | 'CLOSED'
  | 'DECLINED'
  | 'DRAFT'
  | 'SENT'
  | 'SUBMITTED';

export type OrdersFilter = {
  partnerId?: InputMaybe<Scalars['ID']['input']>;
  status?: InputMaybe<OrderStatus>;
};

export type PageInfo = {
  __typename?: 'PageInfo';
  endCursor?: Maybe<Scalars['String']['output']>;
  hasNextPage: Scalars['Boolean']['output'];
};

export type Partner = {
  __typename?: 'Partner';
  /** All non-deleted contacts (active + archived), ordered primary -> active -> archived. Requires partner.contacts.view. */
  contacts: Array<PartnerContact>;
  createdAt: Scalars['DateTime']['output'];
  emailDomain?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  notes?: Maybe<Scalars['String']['output']>;
  phone?: Maybe<Scalars['String']['output']>;
  status: PartnerStatus;
  type: PartnerType;
  updatedAt: Scalars['DateTime']['output'];
  website?: Maybe<Scalars['String']['output']>;
};

export type PartnerContact = {
  __typename?: 'PartnerContact';
  createdAt: Scalars['DateTime']['output'];
  email?: Maybe<Scalars['String']['output']>;
  firstName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isPrimary: Scalars['Boolean']['output'];
  lastName?: Maybe<Scalars['String']['output']>;
  notes?: Maybe<Scalars['String']['output']>;
  phone?: Maybe<Scalars['String']['output']>;
  role?: Maybe<Scalars['String']['output']>;
  status: PartnerContactStatus;
  updatedAt: Scalars['DateTime']['output'];
};

export type PartnerContactStatus =
  | 'ACTIVE'
  | 'ARCHIVED';

export type PartnerStatus =
  | 'ACTIVE'
  | 'ARCHIVED';

export type PartnerType =
  | 'AGENCY'
  | 'ARTIST'
  | 'CREW_COMPANY'
  | 'HOSPITALITY'
  | 'OTHER'
  | 'PRESS'
  | 'SECURITY'
  | 'SPONSOR'
  | 'SUPPLIER'
  | 'VOLUNTEER_ORGANIZATION';

export type PartnersFilter = {
  includeArchived?: InputMaybe<Scalars['Boolean']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<PartnerStatus>;
  type?: InputMaybe<PartnerType>;
};

export type PerDateLimitInput = {
  eventDateId: Scalars['ID']['input'];
  limit: Scalars['Int']['input'];
};

export type Permission = {
  __typename?: 'Permission';
  category: Scalars['String']['output'];
  description: Scalars['String']['output'];
  key: Scalars['String']['output'];
  label: Scalars['String']['output'];
};

export type Plan = {
  __typename?: 'Plan';
  currency: Scalars['String']['output'];
  displayName: Scalars['String']['output'];
  features: PlanFeatures;
  key: PlanKey;
  limits: PlanLimits;
  monthlyPriceCents: Scalars['Int']['output'];
  yearlyMonthlyPriceCents: Scalars['Int']['output'];
};

export type PlanDowngradeOverrun = {
  __typename?: 'PlanDowngradeOverrun';
  targetPlanKey: PlanKey;
  violations: Array<PlanDowngradeOverrunViolation>;
  workspaceId: Scalars['ID']['output'];
};

export type PlanDowngradeOverrunViolation = {
  __typename?: 'PlanDowngradeOverrunViolation';
  current: Scalars['Int']['output'];
  resource: Scalars['String']['output'];
  targetLimit: Scalars['Int']['output'];
};

export type PlanFeatures = {
  __typename?: 'PlanFeatures';
  advancedAccessZones: Scalars['Boolean']['output'];
  advancedAnalytics: Scalars['Boolean']['output'];
  advancedAuditLog: Scalars['Boolean']['output'];
  advancedExports: Scalars['Boolean']['output'];
  advancedOrderForms: Scalars['Boolean']['output'];
  advancedRolesAndPermissions: Scalars['Boolean']['output'];
  apiAccess: Scalars['Boolean']['output'];
  approvalWorkflows: Scalars['Boolean']['output'];
  auditExport: Scalars['Boolean']['output'];
  basicAnalytics: Scalars['Boolean']['output'];
  basicCheckIn: Scalars['Boolean']['output'];
  basicQrCodes: Scalars['Boolean']['output'];
  communitySupport: Scalars['Boolean']['output'];
  csvImportExport: Scalars['Boolean']['output'];
  customDomain: Scalars['Boolean']['output'];
  customEventBranding: Scalars['Boolean']['output'];
  customFields: Scalars['Boolean']['output'];
  customIntegrations: Scalars['Boolean']['output'];
  customSenderName: Scalars['Boolean']['output'];
  customSla: Scalars['Boolean']['output'];
  dataProcessingReview: Scalars['Boolean']['output'];
  dedicatedOnboarding: Scalars['Boolean']['output'];
  dedicatedSupport: Scalars['Boolean']['output'];
  duplicateDetection: Scalars['Boolean']['output'];
  emailConfirmations: Scalars['Boolean']['output'];
  extendedAuditRetention: Scalars['Boolean']['output'];
  guestlistFilters: Scalars['Boolean']['output'];
  hardwareSupport: Scalars['Boolean']['output'];
  multiTeamPortals: Scalars['Boolean']['output'];
  multiVenue: Scalars['Boolean']['output'];
  prioritySupport: Scalars['Boolean']['output'];
  reusableTemplates: Scalars['Boolean']['output'];
  runsheetBrandingRequired: Scalars['Boolean']['output'];
  segmentedEmails: Scalars['Boolean']['output'];
  sso: Scalars['Boolean']['output'];
  standardSupport: Scalars['Boolean']['output'];
  webhooksIntegrations: Scalars['Boolean']['output'];
};

export type PlanKey =
  | 'ENTERPRISE'
  | 'FREE'
  | 'PRO'
  | 'SCALE';

export type PlanLimits = {
  __typename?: 'PlanLimits';
  activeEvents?: Maybe<Scalars['Int']['output']>;
  attendeesPerEvent?: Maybe<Scalars['Int']['output']>;
  guestlistsPerEvent?: Maybe<Scalars['Int']['output']>;
  partnerOrdersPerEvent?: Maybe<Scalars['Int']['output']>;
  workspaceUsers?: Maybe<Scalars['Int']['output']>;
};

export type Query = {
  __typename?: 'Query';
  attendee?: Maybe<Attendee>;
  attendeeActivity: ActivityConnection;
  attendeeByDisplayNumber?: Maybe<Attendee>;
  event?: Maybe<Event>;
  eventBySlug?: Maybe<Event>;
  eventDates: Array<EventDate>;
  eventMemberOptions: Array<EventMemberOption>;
  eventMemberships: Array<EventMembership>;
  eventRoleOptions: Array<EventRoleOption>;
  events: EventsConnection;
  file?: Maybe<File>;
  guestlist?: Maybe<Guestlist>;
  guestlists: Array<Guestlist>;
  invitationByToken?: Maybe<WorkspaceInvitationPreview>;
  item?: Maybe<Item>;
  me: User;
  myActiveSessions: Array<AuthSessionInfo>;
  myEmailPreferences: Array<EmailPreference>;
  myWorkspaces: Array<WorkspaceMembership>;
  order?: Maybe<Order>;
  /** Preview an order_page template rendered with a chosen order's context (internal preview-as-order). */
  orderTemplatePreview: TemplatePreviewResult;
  /** Event-scoped order list. Requires order.view. */
  orders: Array<Order>;
  partner?: Maybe<Partner>;
  partnerActivity: ActivityConnection;
  partners: Array<Partner>;
  permissionCatalog: Array<Permission>;
  planCatalog: Array<Plan>;
  planDowngradeOverrun: PlanDowngradeOverrun;
  restorableWorkspace?: Maybe<Workspace>;
  role?: Maybe<Role>;
  roles: Array<Role>;
  template?: Maybe<Template>;
  /** Briefing template assignments for an event + template type (event.templates.manage). */
  templateAssignments: Array<TemplateAssignment>;
  /** Preview a briefing-page or attendee-email template rendered for a selected attendee (internal). */
  templatePreview: TemplatePreviewResult;
  workspace?: Maybe<Workspace>;
  workspaceActivity: ActivityConnection;
  workspaceBilling: WorkspaceBilling;
  workspaceBillingInvoices: InvoiceConnection;
  workspaceBillingUsage: WorkspaceBillingUsage;
  workspaceBySlug?: Maybe<Workspace>;
  workspaceInvitations: Array<WorkspaceInvitation>;
  workspaceMember?: Maybe<WorkspaceMember>;
  workspaceMembers: Array<WorkspaceMember>;
};


export type QueryAttendeeArgs = {
  id: Scalars['ID']['input'];
};


export type QueryAttendeeActivityArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  attendeeId: Scalars['ID']['input'];
  first?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryAttendeeByDisplayNumberArgs = {
  displayNumber: Scalars['Int']['input'];
  eventId: Scalars['ID']['input'];
};


export type QueryEventArgs = {
  id: Scalars['ID']['input'];
};


export type QueryEventBySlugArgs = {
  eventSlug: Scalars['String']['input'];
  workspaceSlug: Scalars['String']['input'];
};


export type QueryEventDatesArgs = {
  eventId: Scalars['ID']['input'];
};


export type QueryEventMemberOptionsArgs = {
  eventId: Scalars['ID']['input'];
};


export type QueryEventMembershipsArgs = {
  filter?: InputMaybe<EventMembershipFilter>;
  workspaceId: Scalars['ID']['input'];
};


export type QueryEventRoleOptionsArgs = {
  eventId: Scalars['ID']['input'];
};


export type QueryEventsArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  filter?: InputMaybe<EventsFilter>;
  first?: InputMaybe<Scalars['Int']['input']>;
  sort?: InputMaybe<EventsSort>;
  workspaceSlug: Scalars['String']['input'];
};


export type QueryFileArgs = {
  id: Scalars['ID']['input'];
};


export type QueryGuestlistArgs = {
  id: Scalars['ID']['input'];
};


export type QueryGuestlistsArgs = {
  eventId: Scalars['ID']['input'];
  filter?: InputMaybe<GuestlistsFilter>;
};


export type QueryInvitationByTokenArgs = {
  token: Scalars['String']['input'];
};


export type QueryItemArgs = {
  id: Scalars['ID']['input'];
};


export type QueryOrderArgs = {
  id: Scalars['ID']['input'];
};


export type QueryOrderTemplatePreviewArgs = {
  orderId: Scalars['ID']['input'];
  templateId: Scalars['ID']['input'];
};


export type QueryOrdersArgs = {
  eventId: Scalars['ID']['input'];
  filter?: InputMaybe<OrdersFilter>;
};


export type QueryPartnerArgs = {
  id: Scalars['ID']['input'];
};


export type QueryPartnerActivityArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
  partnerId: Scalars['ID']['input'];
};


export type QueryPartnersArgs = {
  filter?: InputMaybe<PartnersFilter>;
  workspaceId: Scalars['ID']['input'];
};


export type QueryPermissionCatalogArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type QueryPlanDowngradeOverrunArgs = {
  targetPlanKey: PlanKey;
  workspaceId: Scalars['ID']['input'];
};


export type QueryRestorableWorkspaceArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type QueryRoleArgs = {
  roleId: Scalars['ID']['input'];
  workspaceId: Scalars['ID']['input'];
};


export type QueryRolesArgs = {
  includeDeleted?: InputMaybe<Scalars['Boolean']['input']>;
  scope?: InputMaybe<RoleScope>;
  workspaceId: Scalars['ID']['input'];
};


export type QueryTemplateArgs = {
  id: Scalars['ID']['input'];
};


export type QueryTemplateAssignmentsArgs = {
  eventId: Scalars['ID']['input'];
  templateType: TemplateType;
};


export type QueryTemplatePreviewArgs = {
  attendeeId: Scalars['ID']['input'];
  templateId: Scalars['ID']['input'];
};


export type QueryWorkspaceArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};


export type QueryWorkspaceActivityArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  filter?: InputMaybe<WorkspaceActivityFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  workspaceId: Scalars['ID']['input'];
};


export type QueryWorkspaceBillingArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type QueryWorkspaceBillingInvoicesArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
  workspaceId: Scalars['ID']['input'];
};


export type QueryWorkspaceBillingUsageArgs = {
  workspaceId: Scalars['ID']['input'];
};


export type QueryWorkspaceBySlugArgs = {
  slug: Scalars['String']['input'];
};


export type QueryWorkspaceInvitationsArgs = {
  includeAccepted?: InputMaybe<Scalars['Boolean']['input']>;
  includeRevoked?: InputMaybe<Scalars['Boolean']['input']>;
  workspaceId: Scalars['ID']['input'];
};


export type QueryWorkspaceMemberArgs = {
  memberId: Scalars['ID']['input'];
  workspaceId: Scalars['ID']['input'];
};


export type QueryWorkspaceMembersArgs = {
  status?: InputMaybe<Array<WorkspaceMembershipStatus>>;
  workspaceId: Scalars['ID']['input'];
};

export type RegisterInput = {
  email: Scalars['String']['input'];
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  password: Scalars['String']['input'];
};

export type RelatedAttendee = {
  __typename?: 'RelatedAttendee';
  attendee: Attendee;
  id: Scalars['ID']['output'];
  relationType?: Maybe<Scalars['String']['output']>;
};

export type ReorderCustomFieldsInput = {
  customFieldIds: Array<Scalars['ID']['input']>;
};

export type ReorderGuestlistsInput = {
  guestlistIds: Array<Scalars['ID']['input']>;
};

export type ReorderItemsInput = {
  itemIds: Array<Scalars['ID']['input']>;
};

export type RequestEmailChangePayload = {
  __typename?: 'RequestEmailChangePayload';
  request: EmailChangeRequest;
};

export type RequestOrderChangesInput = {
  declineAttendeeRows?: InputMaybe<Array<OrderReviewRowInput>>;
  declineItemRows?: InputMaybe<Array<OrderReviewRowInput>>;
  message: Scalars['String']['input'];
};

export type RequestPasswordResetInput = {
  email: Scalars['String']['input'];
};

export type ResetPasswordInput = {
  newPassword: Scalars['String']['input'];
  token: Scalars['String']['input'];
};

export type RestoreWorkspacePayload = {
  __typename?: 'RestoreWorkspacePayload';
  workspace: Workspace;
};

/**
 * One-time payload for the explicit portal-link reveal. Clients must not write
 * this to any normalized cache or persistent storage.
 */
export type RevealOrderPortalLinkPayload = {
  __typename?: 'RevealOrderPortalLinkPayload';
  portalUrl: Scalars['String']['output'];
};

export type RevokeAllOtherSessionsPayload = {
  __typename?: 'RevokeAllOtherSessionsPayload';
  revokedCount: Scalars['Int']['output'];
};

export type RevokeSessionPayload = {
  __typename?: 'RevokeSessionPayload';
  signedOutCurrent: Scalars['Boolean']['output'];
  success: Scalars['Boolean']['output'];
};

export type Role = {
  __typename?: 'Role';
  assignedEventMemberships: EventMembershipConnection;
  assignedInvitations: WorkspaceInvitationConnection;
  assignedMemberCount: Scalars['Int']['output'];
  assignedMembers: WorkspaceMemberConnection;
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  isDeleted: Scalars['Boolean']['output'];
  isSystem: Scalars['Boolean']['output'];
  key?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  permissions: Array<Permission>;
  scope: RoleScope;
  updatedAt: Scalars['DateTime']['output'];
};


export type RoleAssignedEventMembershipsArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
};


export type RoleAssignedInvitationsArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
};


export type RoleAssignedMembersArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
};

export type RoleScope =
  | 'EVENT'
  | 'WORKSPACE';

/** Result of queuing an attendee email template for delivery to one attendee (internal). */
export type SendAttendeeTemplateEmailResult = {
  __typename?: 'SendAttendeeTemplateEmailResult';
  /** Outbox id of the queued email; present only when status is QUEUED. */
  emailId?: Maybe<Scalars['ID']['output']>;
  /** Member-friendly explanation when status is not QUEUED. */
  message?: Maybe<Scalars['String']['output']>;
  status: SendAttendeeTemplateEmailStatus;
};

export type SendAttendeeTemplateEmailStatus =
  | 'ATTENDEE_NOT_FOUND'
  | 'INVALID_CONTENT'
  | 'MISSING_ACTION_URL'
  | 'MISSING_RECIPIENT'
  | 'MISSING_REQUIRED_BLOCK'
  | 'MISSING_SUBJECT'
  | 'QUEUED'
  | 'TEMPLATE_NOT_FOUND'
  | 'UNAVAILABLE'
  | 'UNSUPPORTED_TYPE';

export type SetAttendeeCustomFieldValuesInput = {
  values: Array<AttendeeCustomFieldValueInput>;
};

/**
 * Set or replace a briefing template assignment for a slot. A non-null templateId
 * sets the slot to that template (use_template); omitting templateId disables the
 * slot (opt-out). segmentId is reserved for a later release. 0038A supports
 * guestlist-level briefing_page slots only.
 */
export type SetTemplateAssignmentInput = {
  guestlistId?: InputMaybe<Scalars['ID']['input']>;
  segmentId?: InputMaybe<Scalars['ID']['input']>;
  templateId?: InputMaybe<Scalars['ID']['input']>;
  templateType: TemplateType;
};

export type SortDirection =
  | 'ASC'
  | 'DESC';

export type Subscription = {
  __typename?: 'Subscription';
  _empty?: Maybe<Scalars['String']['output']>;
};

export type SubscriptionStatus =
  | 'ACTIVE'
  | 'CANCELED'
  | 'FREE'
  | 'INCOMPLETE'
  | 'PAST_DUE'
  | 'TRIALING'
  | 'UNPAID';

/**
 * Generic success acknowledgement for mutations and endpoints whose
 * side-effect lives outside the GraphQL response body (e.g. cookies set
 * by the server). Reuse instead of inventing per-mutation Ack types.
 */
export type SuccessResponse = {
  __typename?: 'SuccessResponse';
  success: Scalars['Boolean']['output'];
};

export type Template = {
  __typename?: 'Template';
  /** Structured TemplateDocument JSON (never raw Tiptap JSON). */
  content: Scalars['JSON']['output'];
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  event: Event;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  /** Number of non-deleted guestlists referencing this template (briefing slot). */
  referencedByCount: Scalars['Int']['output'];
  status: TemplateStatus;
  /** Simple global style configuration; null until the author sets one. */
  styleConfiguration?: Maybe<Scalars['JSON']['output']>;
  /** Email subject — present only for email template types; null otherwise. */
  subject?: Maybe<Scalars['String']['output']>;
  type: TemplateType;
  updatedAt: Scalars['DateTime']['output'];
};

export type TemplateAssignment = {
  __typename?: 'TemplateAssignment';
  createdAt: Scalars['DateTime']['output'];
  /** The guestlist this slot targets; null is an event-level slot. */
  guestlist?: Maybe<Guestlist>;
  id: Scalars['ID']['output'];
  mode: AssignmentMode;
  /** The assigned template; null when the slot is disabled. */
  template?: Maybe<Template>;
  templateType: TemplateType;
  updatedAt: Scalars['DateTime']['output'];
};

/** Result of previewing a template rendered for a selected attendee (internal). */
export type TemplatePreviewResult = {
  __typename?: 'TemplatePreviewResult';
  /** Member-friendly explanation when status is not OK. */
  message?: Maybe<Scalars['String']['output']>;
  /** Resolved TemplateRenderModel JSON; present only when status is OK. */
  model?: Maybe<Scalars['JSON']['output']>;
  status: TemplatePreviewStatus;
  /** Resolved email subject; present only for email templates when status is OK. */
  subject?: Maybe<Scalars['String']['output']>;
};

export type TemplatePreviewStatus =
  | 'ATTENDEE_NOT_FOUND'
  | 'INVALID_CONTENT'
  | 'MISSING_REQUIRED_BLOCK'
  | 'MISSING_SUBJECT'
  | 'OK'
  | 'ORDER_NOT_FOUND'
  | 'TEMPLATE_NOT_FOUND'
  | 'UNAVAILABLE'
  | 'UNSUPPORTED_TYPE';

export type TemplateStatus =
  | 'ACTIVE'
  | 'ARCHIVED';

export type TemplateType =
  | 'ATTENDEE_EMAIL'
  | 'BRIEFING_PAGE'
  | 'ORDER_EMAIL'
  | 'ORDER_PAGE';

export type TemplatesFilter = {
  includeArchived?: InputMaybe<Scalars['Boolean']['input']>;
  status?: InputMaybe<TemplateStatus>;
  type?: InputMaybe<TemplateType>;
};

export type TransferWorkspaceOwnershipPayload = {
  __typename?: 'TransferWorkspaceOwnershipPayload';
  newOwner: WorkspaceMember;
  previousOwner: WorkspaceMember;
  workspace: Workspace;
};

export type UpdateAttendeeInput = {
  customFieldValues?: InputMaybe<Array<AttendeeCustomFieldValueInput>>;
  email?: InputMaybe<Scalars['String']['input']>;
  /**
   * Replaces the attendee's selected event dates. Omit to leave dates unchanged; an
   * explicit empty list re-resolves under the same rules as create.
   */
  eventDateIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  guestlistId?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateAttendeeRemarkInput = {
  body: Scalars['String']['input'];
};

export type UpdateCustomFieldInput = {
  defaultValue?: InputMaybe<Scalars['JSON']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
  options?: InputMaybe<Scalars['JSON']['input']>;
  portalEditable?: InputMaybe<Scalars['Boolean']['input']>;
  required?: InputMaybe<Scalars['Boolean']['input']>;
  sticky?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateEmailPreferencesInput = {
  preferences: Array<EmailPreferenceInput>;
};

export type UpdateEventDateInput = {
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  isShowDay?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type UpdateEventInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateGuestlistInput = {
  codePrefix?: InputMaybe<Scalars['String']['input']>;
  color?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateItemInput = {
  appliesToMode?: InputMaybe<ItemAppliesToMode>;
  assignmentScope?: InputMaybe<ItemAssignmentScope>;
  category?: InputMaybe<ItemCategory>;
  color?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  eventDateIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  guestlistIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  icon?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  perDateLimits?: InputMaybe<Array<PerDateLimitInput>>;
  quantityLimit?: InputMaybe<Scalars['Int']['input']>;
  quantityLimitMode?: InputMaybe<ItemQuantityLimitMode>;
};

export type UpdateMeInput = {
  firstName?: InputMaybe<Scalars['String']['input']>;
  language?: InputMaybe<Language>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

/**
 * Patch-style configuration update. Collection fields carry the full desired
 * set and are diffed server-side. Lifecycle fields are not editable here.
 */
export type UpdateOrderInput = {
  allocations?: InputMaybe<Array<OrderItemAllocationInput>>;
  allowEditsAfterSubmit?: InputMaybe<Scalars['Boolean']['input']>;
  approvalMode?: InputMaybe<OrderApprovalMode>;
  deadlineAt?: InputMaybe<Scalars['DateTime']['input']>;
  guestlistIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  instructions?: InputMaybe<Scalars['String']['input']>;
  maxAttendees?: InputMaybe<Scalars['Int']['input']>;
  partnerContactIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  portalTemplateId?: InputMaybe<Scalars['ID']['input']>;
};

export type UpdatePartnerContactInput = {
  email?: InputMaybe<Scalars['String']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  isPrimary?: InputMaybe<Scalars['Boolean']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<Scalars['String']['input']>;
};

export type UpdatePartnerInput = {
  emailDomain?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  type?: InputMaybe<PartnerType>;
  website?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateRoleInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateTemplateInput = {
  content?: InputMaybe<Scalars['JSON']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  styleConfiguration?: InputMaybe<Scalars['JSON']['input']>;
  /** Email subject (email types only); ignored/normalized to null for page/portal types. */
  subject?: InputMaybe<Scalars['String']['input']>;
  /** Type is immutable after creation; an attempt to change it is rejected. */
  type?: InputMaybe<TemplateType>;
};

export type UpdateWorkspaceInput = {
  defaultLocale?: InputMaybe<Scalars['String']['input']>;
  defaultTimezone?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
  startOfWeek?: InputMaybe<WorkspaceStartOfWeek>;
};

/**
 * Input for the updateWorkspaceMember mutation. The title field sets the member's
 * free-text title; an empty string clears it. Validated server-side (trimmed, max
 * 80 chars).
 */
export type UpdateWorkspaceMemberInput = {
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UploadHeader = {
  __typename?: 'UploadHeader';
  name: Scalars['String']['output'];
  value: Scalars['String']['output'];
};

export type User = {
  __typename?: 'User';
  avatar?: Maybe<File>;
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  emailVerifiedAt?: Maybe<Scalars['DateTime']['output']>;
  firstName?: Maybe<Scalars['String']['output']>;
  googleIdentity?: Maybe<GoogleIdentity>;
  id: Scalars['ID']['output'];
  language: Language;
  lastName?: Maybe<Scalars['String']['output']>;
  /**
   * The pending account-email change for this user, when one is active. Only
   * visible to the owner. Null for every other authed or anonymous caller.
   */
  pendingEmailChange?: Maybe<EmailChangeRequest>;
  timezone?: Maybe<Scalars['String']['output']>;
};

export type VerifyEmailPayload = {
  __typename?: 'VerifyEmailPayload';
  success: Scalars['Boolean']['output'];
  user?: Maybe<User>;
};

export type Workspace = {
  __typename?: 'Workspace';
  createdAt: Scalars['DateTime']['output'];
  deactivatedAt?: Maybe<Scalars['DateTime']['output']>;
  deactivatedBy?: Maybe<User>;
  defaultLocale?: Maybe<Scalars['String']['output']>;
  defaultTimezone?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  logo?: Maybe<File>;
  name: Scalars['String']['output'];
  permissions: Array<Scalars['String']['output']>;
  role?: Maybe<Role>;
  slug: Scalars['String']['output'];
  startOfWeek?: Maybe<WorkspaceStartOfWeek>;
  updatedAt: Scalars['DateTime']['output'];
};

export type WorkspaceActivityFilterInput = {
  actorUserIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  includeEventScoped?: InputMaybe<Scalars['Boolean']['input']>;
  since?: InputMaybe<Scalars['DateTime']['input']>;
  types?: InputMaybe<Array<Scalars['String']['input']>>;
  until?: InputMaybe<Scalars['DateTime']['input']>;
};

export type WorkspaceBilling = {
  __typename?: 'WorkspaceBilling';
  billingEmail?: Maybe<Scalars['String']['output']>;
  billingInterval?: Maybe<BillingInterval>;
  cancelAtPeriodEnd: Scalars['Boolean']['output'];
  currentPeriodEnd?: Maybe<Scalars['DateTime']['output']>;
  defaultPaymentMethod?: Maybe<BillingPaymentMethod>;
  lastSyncedAt?: Maybe<Scalars['DateTime']['output']>;
  nextPaymentAttemptAt?: Maybe<Scalars['DateTime']['output']>;
  overLimit: Scalars['Boolean']['output'];
  pendingEffectiveAt?: Maybe<Scalars['DateTime']['output']>;
  pendingInterval?: Maybe<BillingInterval>;
  pendingPlanKey?: Maybe<PlanKey>;
  planKey: PlanKey;
  subscriptionStatus: SubscriptionStatus;
  workspaceId: Scalars['ID']['output'];
};

export type WorkspaceBillingUsage = {
  __typename?: 'WorkspaceBillingUsage';
  activeEventsLimit?: Maybe<Scalars['Int']['output']>;
  activeEventsUsed: Scalars['Int']['output'];
  attendeesPerEventLimit?: Maybe<Scalars['Int']['output']>;
  guestlistsPerEventLimit?: Maybe<Scalars['Int']['output']>;
  largestEventAttendeesUsed: Scalars['Int']['output'];
  largestEventGuestlistsUsed: Scalars['Int']['output'];
  largestEventName?: Maybe<Scalars['String']['output']>;
  largestEventPartnerOrdersUsed: Scalars['Int']['output'];
  partnerOrdersPerEventLimit?: Maybe<Scalars['Int']['output']>;
  usagePeriodStart: Scalars['DateTime']['output'];
  workspaceId: Scalars['ID']['output'];
  workspaceUsersLimit?: Maybe<Scalars['Int']['output']>;
  workspaceUsersUsed: Scalars['Int']['output'];
};

export type WorkspaceInvitation = {
  __typename?: 'WorkspaceInvitation';
  acceptedAt?: Maybe<Scalars['DateTime']['output']>;
  acceptedBy?: Maybe<User>;
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  eventAccessSummary: EventAccessSummary;
  eventGrants: Array<WorkspaceInvitationEventGrant>;
  expiresAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  invitedBy: User;
  revokedAt?: Maybe<Scalars['DateTime']['output']>;
  role: Role;
  status: WorkspaceInvitationStatus;
  updatedAt: Scalars['DateTime']['output'];
  workspace: Workspace;
};

export type WorkspaceInvitationConnection = {
  __typename?: 'WorkspaceInvitationConnection';
  edges: Array<WorkspaceInvitationEdge>;
  pageInfo: PageInfo;
  totalCount: Scalars['Int']['output'];
};

export type WorkspaceInvitationEdge = {
  __typename?: 'WorkspaceInvitationEdge';
  cursor: Scalars['String']['output'];
  node: WorkspaceInvitation;
};

export type WorkspaceInvitationEventGrant = {
  __typename?: 'WorkspaceInvitationEventGrant';
  createdAt: Scalars['DateTime']['output'];
  event: Event;
  grantedBy: User;
  role: Role;
};

export type WorkspaceInvitationPreview = {
  __typename?: 'WorkspaceInvitationPreview';
  email: Scalars['String']['output'];
  expiresAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  invitedBy: InvitationUser;
  role: Role;
  status: WorkspaceInvitationStatus;
  workspace: InvitationWorkspace;
};

export type WorkspaceInvitationStatus =
  | 'ACCEPTED'
  | 'EXPIRED'
  | 'PENDING'
  | 'REVOKED';

export type WorkspaceMember = {
  __typename?: 'WorkspaceMember';
  activity: ActivityConnection;
  createdAt: Scalars['DateTime']['output'];
  eventAccessSummary: EventAccessSummary;
  eventMemberships: Array<EventMembership>;
  id: Scalars['ID']['output'];
  invitedBy?: Maybe<User>;
  joinedAt: Scalars['DateTime']['output'];
  removedAt?: Maybe<Scalars['DateTime']['output']>;
  role: Role;
  status: WorkspaceMembershipStatus;
  /**
   * Optional free-text job title / team for the member (e.g. "Production"). Shown
   * as the author sub-label on internal attendee notes. Null when unset.
   */
  title?: Maybe<Scalars['String']['output']>;
  updatedAt: Scalars['DateTime']['output'];
  user: User;
  workspace: Workspace;
};


export type WorkspaceMemberActivityArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  filter?: InputMaybe<WorkspaceMemberActivityFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
};

export type WorkspaceMemberActivityFilterInput = {
  eventIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  query?: InputMaybe<Scalars['String']['input']>;
  types?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type WorkspaceMemberConnection = {
  __typename?: 'WorkspaceMemberConnection';
  edges: Array<WorkspaceMemberEdge>;
  pageInfo: PageInfo;
  totalCount: Scalars['Int']['output'];
};

export type WorkspaceMemberEdge = {
  __typename?: 'WorkspaceMemberEdge';
  cursor: Scalars['String']['output'];
  node: WorkspaceMember;
};

export type WorkspaceMembership = {
  __typename?: 'WorkspaceMembership';
  id: Scalars['ID']['output'];
  joinedAt?: Maybe<Scalars['DateTime']['output']>;
  role: Role;
  status: WorkspaceMembershipStatus;
  user: User;
  workspace: Workspace;
};

export type WorkspaceMembershipStatus =
  | 'ACTIVE'
  | 'REMOVED';

export type WorkspaceStartOfWeek =
  | 'MONDAY'
  | 'SUNDAY';



export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = Record<PropertyKey, never>, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;





/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = {
  AcceptWorkspaceInvitationInput: AcceptWorkspaceInvitationInput;
  ActivityConnection: ResolverTypeWrapper<Omit<ActivityConnection, 'edges'> & { edges: Array<ResolversTypes['ActivityEdge']> }>;
  ActivityEdge: ResolverTypeWrapper<Omit<ActivityEdge, 'node'> & { node: ResolversTypes['ActivityLogEntry'] }>;
  ActivityLogEntry: ResolverTypeWrapper<ActivityLogEntryParent>;
  AddRelatedAttendeeInput: AddRelatedAttendeeInput;
  AssignItemApprovalIntent: AssignItemApprovalIntent;
  AssignItemInput: AssignItemInput;
  AssignedItem: ResolverTypeWrapper<AssignedItemParent>;
  AssignedItemIssueSource: AssignedItemIssueSource;
  AssignedItemStatus: AssignedItemStatus;
  AssignmentMode: AssignmentMode;
  Attendee: ResolverTypeWrapper<AttendeeParent>;
  AttendeeConnection: ResolverTypeWrapper<AttendeeConnectionParent>;
  AttendeeCustomFieldValue: ResolverTypeWrapper<AttendeeCustomFieldValueParent>;
  AttendeeCustomFieldValueInput: AttendeeCustomFieldValueInput;
  AttendeeEdge: ResolverTypeWrapper<Omit<AttendeeEdge, 'node'> & { node: ResolversTypes['Attendee'] }>;
  AttendeeLifecycleStage: AttendeeLifecycleStage;
  AttendeeRemark: ResolverTypeWrapper<AttendeeRemarkParent>;
  AttendeeSource: AttendeeSource;
  AttendeeStatus: AttendeeStatus;
  AttendeeStatusCount: ResolverTypeWrapper<AttendeeStatusCount>;
  AttendeesFilter: AttendeesFilter;
  AuthSessionInfo: ResolverTypeWrapper<AuthSessionInfo>;
  BillingInterval: BillingInterval;
  BillingPaymentMethod: ResolverTypeWrapper<BillingPaymentMethod>;
  BillingPortalPayload: ResolverTypeWrapper<BillingPortalPayload>;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  CancelEmailChangePayload: ResolverTypeWrapper<Omit<CancelEmailChangePayload, 'user'> & { user: ResolversTypes['User'] }>;
  ChangePasswordInput: ChangePasswordInput;
  CheckIn: ResolverTypeWrapper<CheckInParent>;
  CheckInAttendeeInput: CheckInAttendeeInput;
  CheckInDateScope: CheckInDateScope;
  CheckInRosterConnection: ResolverTypeWrapper<CheckInRosterConnectionParent>;
  CheckInRosterEdge: ResolverTypeWrapper<Omit<CheckInRosterEdge, 'node'> & { node: ResolversTypes['Attendee'] }>;
  CheckInRosterFacets: ResolverTypeWrapper<CheckInRosterFacets>;
  CheckInRosterFilter: CheckInRosterFilter;
  CheckInRosterItemSummary: ResolverTypeWrapper<CheckInRosterItemSummary>;
  CheckInStateFilter: CheckInStateFilter;
  CheckoutSessionPayload: ResolverTypeWrapper<CheckoutSessionPayload>;
  ConfirmEmailChangePayload: ResolverTypeWrapper<Omit<ConfirmEmailChangePayload, 'user'> & { user: ResolversTypes['User'] }>;
  CreateAttendeeInput: CreateAttendeeInput;
  CreateAttendeeRemarkInput: CreateAttendeeRemarkInput;
  CreateCustomFieldInput: CreateCustomFieldInput;
  CreateEventDateInput: CreateEventDateInput;
  CreateEventInput: CreateEventInput;
  CreateEventSetupDateInput: CreateEventSetupDateInput;
  CreateEventSetupGuestlistInput: CreateEventSetupGuestlistInput;
  CreateEventSetupItemInput: CreateEventSetupItemInput;
  CreateFileUploadInput: CreateFileUploadInput;
  CreateFileUploadPayload: ResolverTypeWrapper<Omit<CreateFileUploadPayload, 'file'> & { file: ResolversTypes['File'] }>;
  CreateGuestlistInput: CreateGuestlistInput;
  CreateItemInput: CreateItemInput;
  CreateOrderInput: CreateOrderInput;
  CreatePartnerContactInput: CreatePartnerContactInput;
  CreatePartnerInput: CreatePartnerInput;
  CreateRoleInput: CreateRoleInput;
  CreateTemplateInput: CreateTemplateInput;
  CreateWorkspaceInput: CreateWorkspaceInput;
  CustomField: ResolverTypeWrapper<CustomFieldParent>;
  CustomFieldStatus: CustomFieldStatus;
  CustomFieldType: CustomFieldType;
  CustomFieldsFilter: CustomFieldsFilter;
  DateTime: ResolverTypeWrapper<Scalars['DateTime']['output']>;
  DeactivateWorkspaceInput: DeactivateWorkspaceInput;
  DeactivateWorkspacePayload: ResolverTypeWrapper<Omit<DeactivateWorkspacePayload, 'workspace'> & { workspace: ResolversTypes['Workspace'] }>;
  EmailChangeRequest: ResolverTypeWrapper<EmailChangeRequest>;
  EmailPreference: ResolverTypeWrapper<EmailPreference>;
  EmailPreferenceCategory: EmailPreferenceCategory;
  EmailPreferenceInput: EmailPreferenceInput;
  Event: ResolverTypeWrapper<EventParent>;
  EventAccessSummary: ResolverTypeWrapper<EventAccessSummary>;
  EventDate: ResolverTypeWrapper<EventDate>;
  EventMemberOption: ResolverTypeWrapper<Omit<EventMemberOption, 'user'> & { user: ResolversTypes['User'] }>;
  EventMembership: ResolverTypeWrapper<EventMembershipParent>;
  EventMembershipConnection: ResolverTypeWrapper<Omit<EventMembershipConnection, 'edges'> & { edges: Array<ResolversTypes['EventMembershipEdge']> }>;
  EventMembershipEdge: ResolverTypeWrapper<Omit<EventMembershipEdge, 'node'> & { node: ResolversTypes['EventMembership'] }>;
  EventMembershipFilter: EventMembershipFilter;
  EventRoleOption: ResolverTypeWrapper<EventRoleOption>;
  EventScheduleState: EventScheduleState;
  EventStatus: EventStatus;
  EventsConnection: ResolverTypeWrapper<Omit<EventsConnection, 'edges'> & { edges: Array<ResolversTypes['EventsEdge']> }>;
  EventsEdge: ResolverTypeWrapper<Omit<EventsEdge, 'node'> & { node: ResolversTypes['Event'] }>;
  EventsFilter: EventsFilter;
  EventsSort: EventsSort;
  EventsSortField: EventsSortField;
  File: ResolverTypeWrapper<FileParent>;
  FileKind: FileKind;
  FileStatus: FileStatus;
  GoogleIdentity: ResolverTypeWrapper<GoogleIdentity>;
  GrantEventMembershipInput: GrantEventMembershipInput;
  Guestlist: ResolverTypeWrapper<GuestlistParent>;
  GuestlistStatus: GuestlistStatus;
  GuestlistsFilter: GuestlistsFilter;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  InvitationUser: ResolverTypeWrapper<InvitationUser>;
  InvitationWorkspace: ResolverTypeWrapper<InvitationWorkspace>;
  InviteWorkspaceMemberEventGrantInput: InviteWorkspaceMemberEventGrantInput;
  InviteWorkspaceMemberInput: InviteWorkspaceMemberInput;
  InviteWorkspaceMemberPayload: ResolverTypeWrapper<Omit<InviteWorkspaceMemberPayload, 'invitation'> & { invitation: ResolversTypes['WorkspaceInvitation'] }>;
  Invoice: ResolverTypeWrapper<Invoice>;
  InvoiceConnection: ResolverTypeWrapper<InvoiceConnection>;
  InvoiceEdge: ResolverTypeWrapper<InvoiceEdge>;
  Item: ResolverTypeWrapper<ItemParent>;
  ItemAppliesToMode: ItemAppliesToMode;
  ItemAssignmentScope: ItemAssignmentScope;
  ItemCategory: ItemCategory;
  ItemDateLimit: ResolverTypeWrapper<ItemDateLimitParent>;
  ItemQuantityLimitMode: ItemQuantityLimitMode;
  ItemRequestScope: ItemRequestScope;
  ItemStatus: ItemStatus;
  ItemsFilter: ItemsFilter;
  JSON: ResolverTypeWrapper<Scalars['JSON']['output']>;
  Language: Language;
  LoginInput: LoginInput;
  Mutation: ResolverTypeWrapper<Record<PropertyKey, never>>;
  Order: ResolverTypeWrapper<OrderParent>;
  OrderAllocationCounters: ResolverTypeWrapper<OrderAllocationCounters>;
  OrderApprovalMode: OrderApprovalMode;
  OrderContact: ResolverTypeWrapper<OrderContactParent>;
  OrderDerivedBadges: ResolverTypeWrapper<OrderDerivedBadges>;
  OrderItemAllocation: ResolverTypeWrapper<OrderItemAllocationParent>;
  OrderItemAllocationInput: OrderItemAllocationInput;
  OrderItemRequest: ResolverTypeWrapper<OrderItemRequestParent>;
  OrderPendingCounts: ResolverTypeWrapper<OrderPendingCounts>;
  OrderReviewRowInput: OrderReviewRowInput;
  OrderStatus: OrderStatus;
  OrdersFilter: OrdersFilter;
  PageInfo: ResolverTypeWrapper<PageInfo>;
  Partner: ResolverTypeWrapper<PartnerParent>;
  PartnerContact: ResolverTypeWrapper<PartnerContactParent>;
  PartnerContactStatus: PartnerContactStatus;
  PartnerStatus: PartnerStatus;
  PartnerType: PartnerType;
  PartnersFilter: PartnersFilter;
  PerDateLimitInput: PerDateLimitInput;
  Permission: ResolverTypeWrapper<Permission>;
  Plan: ResolverTypeWrapper<Plan>;
  PlanDowngradeOverrun: ResolverTypeWrapper<PlanDowngradeOverrun>;
  PlanDowngradeOverrunViolation: ResolverTypeWrapper<PlanDowngradeOverrunViolation>;
  PlanFeatures: ResolverTypeWrapper<PlanFeatures>;
  PlanKey: PlanKey;
  PlanLimits: ResolverTypeWrapper<PlanLimits>;
  Query: ResolverTypeWrapper<Record<PropertyKey, never>>;
  RegisterInput: RegisterInput;
  RelatedAttendee: ResolverTypeWrapper<RelatedAttendeeParent>;
  ReorderCustomFieldsInput: ReorderCustomFieldsInput;
  ReorderGuestlistsInput: ReorderGuestlistsInput;
  ReorderItemsInput: ReorderItemsInput;
  RequestEmailChangePayload: ResolverTypeWrapper<RequestEmailChangePayload>;
  RequestOrderChangesInput: RequestOrderChangesInput;
  RequestPasswordResetInput: RequestPasswordResetInput;
  ResetPasswordInput: ResetPasswordInput;
  RestoreWorkspacePayload: ResolverTypeWrapper<Omit<RestoreWorkspacePayload, 'workspace'> & { workspace: ResolversTypes['Workspace'] }>;
  RevealOrderPortalLinkPayload: ResolverTypeWrapper<RevealOrderPortalLinkPayload>;
  RevokeAllOtherSessionsPayload: ResolverTypeWrapper<RevokeAllOtherSessionsPayload>;
  RevokeSessionPayload: ResolverTypeWrapper<RevokeSessionPayload>;
  Role: ResolverTypeWrapper<RoleParent>;
  RoleScope: RoleScope;
  SendAttendeeTemplateEmailResult: ResolverTypeWrapper<SendAttendeeTemplateEmailResult>;
  SendAttendeeTemplateEmailStatus: SendAttendeeTemplateEmailStatus;
  SetAttendeeCustomFieldValuesInput: SetAttendeeCustomFieldValuesInput;
  SetTemplateAssignmentInput: SetTemplateAssignmentInput;
  SortDirection: SortDirection;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  Subscription: ResolverTypeWrapper<Record<PropertyKey, never>>;
  SubscriptionStatus: SubscriptionStatus;
  SuccessResponse: ResolverTypeWrapper<SuccessResponse>;
  Template: ResolverTypeWrapper<TemplateParent>;
  TemplateAssignment: ResolverTypeWrapper<TemplateAssignmentParent>;
  TemplatePreviewResult: ResolverTypeWrapper<TemplatePreviewResult>;
  TemplatePreviewStatus: TemplatePreviewStatus;
  TemplateStatus: TemplateStatus;
  TemplateType: TemplateType;
  TemplatesFilter: TemplatesFilter;
  TransferWorkspaceOwnershipPayload: ResolverTypeWrapper<Omit<TransferWorkspaceOwnershipPayload, 'newOwner' | 'previousOwner' | 'workspace'> & { newOwner: ResolversTypes['WorkspaceMember'], previousOwner: ResolversTypes['WorkspaceMember'], workspace: ResolversTypes['Workspace'] }>;
  UpdateAttendeeInput: UpdateAttendeeInput;
  UpdateAttendeeRemarkInput: UpdateAttendeeRemarkInput;
  UpdateCustomFieldInput: UpdateCustomFieldInput;
  UpdateEmailPreferencesInput: UpdateEmailPreferencesInput;
  UpdateEventDateInput: UpdateEventDateInput;
  UpdateEventInput: UpdateEventInput;
  UpdateGuestlistInput: UpdateGuestlistInput;
  UpdateItemInput: UpdateItemInput;
  UpdateMeInput: UpdateMeInput;
  UpdateOrderInput: UpdateOrderInput;
  UpdatePartnerContactInput: UpdatePartnerContactInput;
  UpdatePartnerInput: UpdatePartnerInput;
  UpdateRoleInput: UpdateRoleInput;
  UpdateTemplateInput: UpdateTemplateInput;
  UpdateWorkspaceInput: UpdateWorkspaceInput;
  UpdateWorkspaceMemberInput: UpdateWorkspaceMemberInput;
  UploadHeader: ResolverTypeWrapper<UploadHeader>;
  User: ResolverTypeWrapper<UserParent>;
  VerifyEmailPayload: ResolverTypeWrapper<Omit<VerifyEmailPayload, 'user'> & { user?: Maybe<ResolversTypes['User']> }>;
  Workspace: ResolverTypeWrapper<WorkspaceParent>;
  WorkspaceActivityFilterInput: WorkspaceActivityFilterInput;
  WorkspaceBilling: ResolverTypeWrapper<WorkspaceBilling>;
  WorkspaceBillingUsage: ResolverTypeWrapper<WorkspaceBillingUsage>;
  WorkspaceInvitation: ResolverTypeWrapper<WorkspaceInvitationParent>;
  WorkspaceInvitationConnection: ResolverTypeWrapper<Omit<WorkspaceInvitationConnection, 'edges'> & { edges: Array<ResolversTypes['WorkspaceInvitationEdge']> }>;
  WorkspaceInvitationEdge: ResolverTypeWrapper<Omit<WorkspaceInvitationEdge, 'node'> & { node: ResolversTypes['WorkspaceInvitation'] }>;
  WorkspaceInvitationEventGrant: ResolverTypeWrapper<WorkspaceInvitationEventGrantParent>;
  WorkspaceInvitationPreview: ResolverTypeWrapper<WorkspaceInvitationPreviewParent>;
  WorkspaceInvitationStatus: WorkspaceInvitationStatus;
  WorkspaceMember: ResolverTypeWrapper<WorkspaceMemberParent>;
  WorkspaceMemberActivityFilterInput: WorkspaceMemberActivityFilterInput;
  WorkspaceMemberConnection: ResolverTypeWrapper<Omit<WorkspaceMemberConnection, 'edges'> & { edges: Array<ResolversTypes['WorkspaceMemberEdge']> }>;
  WorkspaceMemberEdge: ResolverTypeWrapper<Omit<WorkspaceMemberEdge, 'node'> & { node: ResolversTypes['WorkspaceMember'] }>;
  WorkspaceMembership: ResolverTypeWrapper<WorkspaceMembershipParent>;
  WorkspaceMembershipStatus: WorkspaceMembershipStatus;
  WorkspaceStartOfWeek: WorkspaceStartOfWeek;
};

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = {
  AcceptWorkspaceInvitationInput: AcceptWorkspaceInvitationInput;
  ActivityConnection: Omit<ActivityConnection, 'edges'> & { edges: Array<ResolversParentTypes['ActivityEdge']> };
  ActivityEdge: Omit<ActivityEdge, 'node'> & { node: ResolversParentTypes['ActivityLogEntry'] };
  ActivityLogEntry: ActivityLogEntryParent;
  AddRelatedAttendeeInput: AddRelatedAttendeeInput;
  AssignItemInput: AssignItemInput;
  AssignedItem: AssignedItemParent;
  Attendee: AttendeeParent;
  AttendeeConnection: AttendeeConnectionParent;
  AttendeeCustomFieldValue: AttendeeCustomFieldValueParent;
  AttendeeCustomFieldValueInput: AttendeeCustomFieldValueInput;
  AttendeeEdge: Omit<AttendeeEdge, 'node'> & { node: ResolversParentTypes['Attendee'] };
  AttendeeRemark: AttendeeRemarkParent;
  AttendeeStatusCount: AttendeeStatusCount;
  AttendeesFilter: AttendeesFilter;
  AuthSessionInfo: AuthSessionInfo;
  BillingPaymentMethod: BillingPaymentMethod;
  BillingPortalPayload: BillingPortalPayload;
  Boolean: Scalars['Boolean']['output'];
  CancelEmailChangePayload: Omit<CancelEmailChangePayload, 'user'> & { user: ResolversParentTypes['User'] };
  ChangePasswordInput: ChangePasswordInput;
  CheckIn: CheckInParent;
  CheckInAttendeeInput: CheckInAttendeeInput;
  CheckInRosterConnection: CheckInRosterConnectionParent;
  CheckInRosterEdge: Omit<CheckInRosterEdge, 'node'> & { node: ResolversParentTypes['Attendee'] };
  CheckInRosterFacets: CheckInRosterFacets;
  CheckInRosterFilter: CheckInRosterFilter;
  CheckInRosterItemSummary: CheckInRosterItemSummary;
  CheckoutSessionPayload: CheckoutSessionPayload;
  ConfirmEmailChangePayload: Omit<ConfirmEmailChangePayload, 'user'> & { user: ResolversParentTypes['User'] };
  CreateAttendeeInput: CreateAttendeeInput;
  CreateAttendeeRemarkInput: CreateAttendeeRemarkInput;
  CreateCustomFieldInput: CreateCustomFieldInput;
  CreateEventDateInput: CreateEventDateInput;
  CreateEventInput: CreateEventInput;
  CreateEventSetupDateInput: CreateEventSetupDateInput;
  CreateEventSetupGuestlistInput: CreateEventSetupGuestlistInput;
  CreateEventSetupItemInput: CreateEventSetupItemInput;
  CreateFileUploadInput: CreateFileUploadInput;
  CreateFileUploadPayload: Omit<CreateFileUploadPayload, 'file'> & { file: ResolversParentTypes['File'] };
  CreateGuestlistInput: CreateGuestlistInput;
  CreateItemInput: CreateItemInput;
  CreateOrderInput: CreateOrderInput;
  CreatePartnerContactInput: CreatePartnerContactInput;
  CreatePartnerInput: CreatePartnerInput;
  CreateRoleInput: CreateRoleInput;
  CreateTemplateInput: CreateTemplateInput;
  CreateWorkspaceInput: CreateWorkspaceInput;
  CustomField: CustomFieldParent;
  CustomFieldsFilter: CustomFieldsFilter;
  DateTime: Scalars['DateTime']['output'];
  DeactivateWorkspaceInput: DeactivateWorkspaceInput;
  DeactivateWorkspacePayload: Omit<DeactivateWorkspacePayload, 'workspace'> & { workspace: ResolversParentTypes['Workspace'] };
  EmailChangeRequest: EmailChangeRequest;
  EmailPreference: EmailPreference;
  EmailPreferenceInput: EmailPreferenceInput;
  Event: EventParent;
  EventAccessSummary: EventAccessSummary;
  EventDate: EventDate;
  EventMemberOption: Omit<EventMemberOption, 'user'> & { user: ResolversParentTypes['User'] };
  EventMembership: EventMembershipParent;
  EventMembershipConnection: Omit<EventMembershipConnection, 'edges'> & { edges: Array<ResolversParentTypes['EventMembershipEdge']> };
  EventMembershipEdge: Omit<EventMembershipEdge, 'node'> & { node: ResolversParentTypes['EventMembership'] };
  EventMembershipFilter: EventMembershipFilter;
  EventRoleOption: EventRoleOption;
  EventsConnection: Omit<EventsConnection, 'edges'> & { edges: Array<ResolversParentTypes['EventsEdge']> };
  EventsEdge: Omit<EventsEdge, 'node'> & { node: ResolversParentTypes['Event'] };
  EventsFilter: EventsFilter;
  EventsSort: EventsSort;
  File: FileParent;
  GoogleIdentity: GoogleIdentity;
  GrantEventMembershipInput: GrantEventMembershipInput;
  Guestlist: GuestlistParent;
  GuestlistsFilter: GuestlistsFilter;
  ID: Scalars['ID']['output'];
  Int: Scalars['Int']['output'];
  InvitationUser: InvitationUser;
  InvitationWorkspace: InvitationWorkspace;
  InviteWorkspaceMemberEventGrantInput: InviteWorkspaceMemberEventGrantInput;
  InviteWorkspaceMemberInput: InviteWorkspaceMemberInput;
  InviteWorkspaceMemberPayload: Omit<InviteWorkspaceMemberPayload, 'invitation'> & { invitation: ResolversParentTypes['WorkspaceInvitation'] };
  Invoice: Invoice;
  InvoiceConnection: InvoiceConnection;
  InvoiceEdge: InvoiceEdge;
  Item: ItemParent;
  ItemDateLimit: ItemDateLimitParent;
  ItemsFilter: ItemsFilter;
  JSON: Scalars['JSON']['output'];
  LoginInput: LoginInput;
  Mutation: Record<PropertyKey, never>;
  Order: OrderParent;
  OrderAllocationCounters: OrderAllocationCounters;
  OrderContact: OrderContactParent;
  OrderDerivedBadges: OrderDerivedBadges;
  OrderItemAllocation: OrderItemAllocationParent;
  OrderItemAllocationInput: OrderItemAllocationInput;
  OrderItemRequest: OrderItemRequestParent;
  OrderPendingCounts: OrderPendingCounts;
  OrderReviewRowInput: OrderReviewRowInput;
  OrdersFilter: OrdersFilter;
  PageInfo: PageInfo;
  Partner: PartnerParent;
  PartnerContact: PartnerContactParent;
  PartnersFilter: PartnersFilter;
  PerDateLimitInput: PerDateLimitInput;
  Permission: Permission;
  Plan: Plan;
  PlanDowngradeOverrun: PlanDowngradeOverrun;
  PlanDowngradeOverrunViolation: PlanDowngradeOverrunViolation;
  PlanFeatures: PlanFeatures;
  PlanLimits: PlanLimits;
  Query: Record<PropertyKey, never>;
  RegisterInput: RegisterInput;
  RelatedAttendee: RelatedAttendeeParent;
  ReorderCustomFieldsInput: ReorderCustomFieldsInput;
  ReorderGuestlistsInput: ReorderGuestlistsInput;
  ReorderItemsInput: ReorderItemsInput;
  RequestEmailChangePayload: RequestEmailChangePayload;
  RequestOrderChangesInput: RequestOrderChangesInput;
  RequestPasswordResetInput: RequestPasswordResetInput;
  ResetPasswordInput: ResetPasswordInput;
  RestoreWorkspacePayload: Omit<RestoreWorkspacePayload, 'workspace'> & { workspace: ResolversParentTypes['Workspace'] };
  RevealOrderPortalLinkPayload: RevealOrderPortalLinkPayload;
  RevokeAllOtherSessionsPayload: RevokeAllOtherSessionsPayload;
  RevokeSessionPayload: RevokeSessionPayload;
  Role: RoleParent;
  SendAttendeeTemplateEmailResult: SendAttendeeTemplateEmailResult;
  SetAttendeeCustomFieldValuesInput: SetAttendeeCustomFieldValuesInput;
  SetTemplateAssignmentInput: SetTemplateAssignmentInput;
  String: Scalars['String']['output'];
  Subscription: Record<PropertyKey, never>;
  SuccessResponse: SuccessResponse;
  Template: TemplateParent;
  TemplateAssignment: TemplateAssignmentParent;
  TemplatePreviewResult: TemplatePreviewResult;
  TemplatesFilter: TemplatesFilter;
  TransferWorkspaceOwnershipPayload: Omit<TransferWorkspaceOwnershipPayload, 'newOwner' | 'previousOwner' | 'workspace'> & { newOwner: ResolversParentTypes['WorkspaceMember'], previousOwner: ResolversParentTypes['WorkspaceMember'], workspace: ResolversParentTypes['Workspace'] };
  UpdateAttendeeInput: UpdateAttendeeInput;
  UpdateAttendeeRemarkInput: UpdateAttendeeRemarkInput;
  UpdateCustomFieldInput: UpdateCustomFieldInput;
  UpdateEmailPreferencesInput: UpdateEmailPreferencesInput;
  UpdateEventDateInput: UpdateEventDateInput;
  UpdateEventInput: UpdateEventInput;
  UpdateGuestlistInput: UpdateGuestlistInput;
  UpdateItemInput: UpdateItemInput;
  UpdateMeInput: UpdateMeInput;
  UpdateOrderInput: UpdateOrderInput;
  UpdatePartnerContactInput: UpdatePartnerContactInput;
  UpdatePartnerInput: UpdatePartnerInput;
  UpdateRoleInput: UpdateRoleInput;
  UpdateTemplateInput: UpdateTemplateInput;
  UpdateWorkspaceInput: UpdateWorkspaceInput;
  UpdateWorkspaceMemberInput: UpdateWorkspaceMemberInput;
  UploadHeader: UploadHeader;
  User: UserParent;
  VerifyEmailPayload: Omit<VerifyEmailPayload, 'user'> & { user?: Maybe<ResolversParentTypes['User']> };
  Workspace: WorkspaceParent;
  WorkspaceActivityFilterInput: WorkspaceActivityFilterInput;
  WorkspaceBilling: WorkspaceBilling;
  WorkspaceBillingUsage: WorkspaceBillingUsage;
  WorkspaceInvitation: WorkspaceInvitationParent;
  WorkspaceInvitationConnection: Omit<WorkspaceInvitationConnection, 'edges'> & { edges: Array<ResolversParentTypes['WorkspaceInvitationEdge']> };
  WorkspaceInvitationEdge: Omit<WorkspaceInvitationEdge, 'node'> & { node: ResolversParentTypes['WorkspaceInvitation'] };
  WorkspaceInvitationEventGrant: WorkspaceInvitationEventGrantParent;
  WorkspaceInvitationPreview: WorkspaceInvitationPreviewParent;
  WorkspaceMember: WorkspaceMemberParent;
  WorkspaceMemberActivityFilterInput: WorkspaceMemberActivityFilterInput;
  WorkspaceMemberConnection: Omit<WorkspaceMemberConnection, 'edges'> & { edges: Array<ResolversParentTypes['WorkspaceMemberEdge']> };
  WorkspaceMemberEdge: Omit<WorkspaceMemberEdge, 'node'> & { node: ResolversParentTypes['WorkspaceMember'] };
  WorkspaceMembership: WorkspaceMembershipParent;
};

export type ActivityConnectionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ActivityConnection'] = ResolversParentTypes['ActivityConnection']> = {
  edges?: Resolver<Array<ResolversTypes['ActivityEdge']>, ParentType, ContextType>;
  pageInfo?: Resolver<ResolversTypes['PageInfo'], ParentType, ContextType>;
  totalCount?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
};

export type ActivityEdgeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ActivityEdge'] = ResolversParentTypes['ActivityEdge']> = {
  cursor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  node?: Resolver<ResolversTypes['ActivityLogEntry'], ParentType, ContextType>;
};

export type ActivityLogEntryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ActivityLogEntry'] = ResolversParentTypes['ActivityLogEntry']> = {
  actorLabel?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  actorType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  actorUser?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  actorUserId?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  event?: Resolver<Maybe<ResolversTypes['Event']>, ParentType, ContextType>;
  eventId?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  metadata?: Resolver<ResolversTypes['JSON'], ParentType, ContextType>;
  summary?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  targetAttendee?: Resolver<Maybe<ResolversTypes['Attendee']>, ParentType, ContextType>;
  targetId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  targetType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
};

export type AssignedItemResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AssignedItem'] = ResolversParentTypes['AssignedItem']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  createdBy?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  eventDate?: Resolver<Maybe<ResolversTypes['EventDate']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  issueSource?: Resolver<Maybe<ResolversTypes['AssignedItemIssueSource']>, ParentType, ContextType>;
  issuedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  issuedBy?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  item?: Resolver<ResolversTypes['Item'], ParentType, ContextType>;
  reviewNote?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['AssignedItemStatus'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type AttendeeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Attendee'] = ResolversParentTypes['Attendee']> = {
  activeCheckIn?: Resolver<Maybe<ResolversTypes['CheckIn']>, ParentType, ContextType>;
  assignedItems?: Resolver<Array<ResolversTypes['AssignedItem']>, ParentType, ContextType>;
  briefingUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  checkIns?: Resolver<Array<ResolversTypes['CheckIn']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  customFieldValues?: Resolver<Array<ResolversTypes['AttendeeCustomFieldValue']>, ParentType, ContextType>;
  displayId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  displayNumber?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  email?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  event?: Resolver<ResolversTypes['Event'], ParentType, ContextType>;
  eventDates?: Resolver<Array<ResolversTypes['EventDate']>, ParentType, ContextType>;
  guestlist?: Resolver<ResolversTypes['Guestlist'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lifecycleStage?: Resolver<ResolversTypes['AttendeeLifecycleStage'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  relatedAttendees?: Resolver<Array<ResolversTypes['RelatedAttendee']>, ParentType, ContextType>;
  remarks?: Resolver<Array<ResolversTypes['AttendeeRemark']>, ParentType, ContextType>;
  reviewNote?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  source?: Resolver<ResolversTypes['AttendeeSource'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['AttendeeStatus'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type AttendeeConnectionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendeeConnection'] = ResolversParentTypes['AttendeeConnection']> = {
  edges?: Resolver<Array<ResolversTypes['AttendeeEdge']>, ParentType, ContextType>;
  groupCounts?: Resolver<Array<ResolversTypes['AttendeeStatusCount']>, ParentType, ContextType>;
  pageInfo?: Resolver<ResolversTypes['PageInfo'], ParentType, ContextType>;
  totalCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AttendeeCustomFieldValueResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendeeCustomFieldValue'] = ResolversParentTypes['AttendeeCustomFieldValue']> = {
  customField?: Resolver<ResolversTypes['CustomField'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  value?: Resolver<Maybe<ResolversTypes['JSON']>, ParentType, ContextType>;
};

export type AttendeeEdgeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendeeEdge'] = ResolversParentTypes['AttendeeEdge']> = {
  cursor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  node?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType>;
};

export type AttendeeRemarkResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendeeRemark'] = ResolversParentTypes['AttendeeRemark']> = {
  body?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  createdBy?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  createdByTitle?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type AttendeeStatusCountResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendeeStatusCount'] = ResolversParentTypes['AttendeeStatusCount']> = {
  count?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['AttendeeStatus'], ParentType, ContextType>;
};

export type AuthSessionInfoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AuthSessionInfo'] = ResolversParentTypes['AuthSessionInfo']> = {
  city?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  country?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  expiresAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  ipAddress?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  isCurrent?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  userAgent?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type BillingPaymentMethodResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['BillingPaymentMethod'] = ResolversParentTypes['BillingPaymentMethod']> = {
  brand?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  expMonth?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  expYear?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  last4?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type BillingPortalPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['BillingPortalPayload'] = ResolversParentTypes['BillingPortalPayload']> = {
  portalUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type CancelEmailChangePayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CancelEmailChangePayload'] = ResolversParentTypes['CancelEmailChangePayload']> = {
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
};

export type CheckInResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CheckIn'] = ResolversParentTypes['CheckIn']> = {
  checkedInAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  checkedInBy?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  eventDate?: Resolver<Maybe<ResolversTypes['EventDate']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
};

export type CheckInRosterConnectionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CheckInRosterConnection'] = ResolversParentTypes['CheckInRosterConnection']> = {
  edges?: Resolver<Array<ResolversTypes['CheckInRosterEdge']>, ParentType, ContextType>;
  facets?: Resolver<ResolversTypes['CheckInRosterFacets'], ParentType, ContextType>;
  pageInfo?: Resolver<ResolversTypes['PageInfo'], ParentType, ContextType>;
  totalCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type CheckInRosterEdgeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CheckInRosterEdge'] = ResolversParentTypes['CheckInRosterEdge']> = {
  cursor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  itemSummary?: Resolver<ResolversTypes['CheckInRosterItemSummary'], ParentType, ContextType>;
  node?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType>;
  remarkCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type CheckInRosterFacetsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CheckInRosterFacets'] = ResolversParentTypes['CheckInRosterFacets']> = {
  attending?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  checkedIn?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  issues?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  notAttending?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  notCheckedIn?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type CheckInRosterItemSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CheckInRosterItemSummary'] = ResolversParentTypes['CheckInRosterItemSummary']> = {
  assigned?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  issuable?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  issued?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type CheckoutSessionPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CheckoutSessionPayload'] = ResolversParentTypes['CheckoutSessionPayload']> = {
  checkoutUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ConfirmEmailChangePayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ConfirmEmailChangePayload'] = ResolversParentTypes['ConfirmEmailChangePayload']> = {
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
};

export type CreateFileUploadPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CreateFileUploadPayload'] = ResolversParentTypes['CreateFileUploadPayload']> = {
  expiresAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  file?: Resolver<ResolversTypes['File'], ParentType, ContextType>;
  headers?: Resolver<Array<ResolversTypes['UploadHeader']>, ParentType, ContextType>;
  method?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  uploadUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type CustomFieldResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CustomField'] = ResolversParentTypes['CustomField']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  defaultValue?: Resolver<Maybe<ResolversTypes['JSON']>, ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  guestlist?: Resolver<ResolversTypes['Guestlist'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  key?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  options?: Resolver<Maybe<ResolversTypes['JSON']>, ParentType, ContextType>;
  portalEditable?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  required?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  sortOrder?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['CustomFieldStatus'], ParentType, ContextType>;
  sticky?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['CustomFieldType'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export interface DateTimeScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['DateTime'], any> {
  name: 'DateTime';
}

export type DeactivateWorkspacePayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DeactivateWorkspacePayload'] = ResolversParentTypes['DeactivateWorkspacePayload']> = {
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
};

export type EmailChangeRequestResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmailChangeRequest'] = ResolversParentTypes['EmailChangeRequest']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  expiresAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  newEmail?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type EmailPreferenceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmailPreference'] = ResolversParentTypes['EmailPreference']> = {
  category?: Resolver<ResolversTypes['EmailPreferenceCategory'], ParentType, ContextType>;
  emailType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  enabled?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  mandatory?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type EventResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Event'] = ResolversParentTypes['Event']> = {
  archivedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  attendeeCount?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  attendees?: Resolver<ResolversTypes['AttendeeConnection'], ParentType, ContextType, Partial<EventAttendeesArgs>>;
  checkInRoster?: Resolver<ResolversTypes['CheckInRosterConnection'], ParentType, ContextType, Partial<EventCheckInRosterArgs>>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  dates?: Resolver<Array<ResolversTypes['EventDate']>, ParentType, ContextType>;
  deletedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  image?: Resolver<Maybe<ResolversTypes['File']>, ParentType, ContextType>;
  items?: Resolver<Array<ResolversTypes['Item']>, ParentType, ContextType, Partial<EventItemsArgs>>;
  location?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  permissions?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  scheduleState?: Resolver<Maybe<ResolversTypes['EventScheduleState']>, ParentType, ContextType>;
  slug?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['EventStatus'], ParentType, ContextType>;
  templates?: Resolver<Array<ResolversTypes['Template']>, ParentType, ContextType, Partial<EventTemplatesArgs>>;
  timezone?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
};

export type EventAccessSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventAccessSummary'] = ResolversParentTypes['EventAccessSummary']> = {
  allEvents?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  specificEventCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type EventDateResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventDate'] = ResolversParentTypes['EventDate']> = {
  endsAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isShowDay?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  name?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  startsAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type EventMemberOptionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventMemberOption'] = ResolversParentTypes['EventMemberOption']> = {
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
};

export type EventMembershipResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventMembership'] = ResolversParentTypes['EventMembership']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  createdBy?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  event?: Resolver<ResolversTypes['Event'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
  workspaceMember?: Resolver<ResolversTypes['WorkspaceMember'], ParentType, ContextType>;
};

export type EventMembershipConnectionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventMembershipConnection'] = ResolversParentTypes['EventMembershipConnection']> = {
  edges?: Resolver<Array<ResolversTypes['EventMembershipEdge']>, ParentType, ContextType>;
  pageInfo?: Resolver<ResolversTypes['PageInfo'], ParentType, ContextType>;
  totalCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type EventMembershipEdgeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventMembershipEdge'] = ResolversParentTypes['EventMembershipEdge']> = {
  cursor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  node?: Resolver<ResolversTypes['EventMembership'], ParentType, ContextType>;
};

export type EventRoleOptionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventRoleOption'] = ResolversParentTypes['EventRoleOption']> = {
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isSystem?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  key?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type EventsConnectionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventsConnection'] = ResolversParentTypes['EventsConnection']> = {
  edges?: Resolver<Array<ResolversTypes['EventsEdge']>, ParentType, ContextType>;
  pageInfo?: Resolver<ResolversTypes['PageInfo'], ParentType, ContextType>;
  totalCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type EventsEdgeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EventsEdge'] = ResolversParentTypes['EventsEdge']> = {
  cursor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  node?: Resolver<ResolversTypes['Event'], ParentType, ContextType>;
};

export type FileResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['File'] = ResolversParentTypes['File']> = {
  completedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  deletedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['FileKind'], ParentType, ContextType>;
  mimeType?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sizeBytes?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['FileStatus'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  url?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type GoogleIdentityResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['GoogleIdentity'] = ResolversParentTypes['GoogleIdentity']> = {
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  linkedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type GuestlistResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Guestlist'] = ResolversParentTypes['Guestlist']> = {
  attendeeCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  codePrefix?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  color?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  customFields?: Resolver<Array<ResolversTypes['CustomField']>, ParentType, ContextType, Partial<GuestlistCustomFieldsArgs>>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  event?: Resolver<ResolversTypes['Event'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  slug?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sortOrder?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['GuestlistStatus'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type InvitationUserResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['InvitationUser'] = ResolversParentTypes['InvitationUser']> = {
  firstName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lastName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type InvitationWorkspaceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['InvitationWorkspace'] = ResolversParentTypes['InvitationWorkspace']> = {
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  slug?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type InviteWorkspaceMemberPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['InviteWorkspaceMemberPayload'] = ResolversParentTypes['InviteWorkspaceMemberPayload']> = {
  emailSent?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  invitation?: Resolver<ResolversTypes['WorkspaceInvitation'], ParentType, ContextType>;
};

export type InvoiceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Invoice'] = ResolversParentTypes['Invoice']> = {
  amountDueCents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  currency?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  hostedInvoiceUrl?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  invoicePdfUrl?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type InvoiceConnectionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['InvoiceConnection'] = ResolversParentTypes['InvoiceConnection']> = {
  edges?: Resolver<Array<ResolversTypes['InvoiceEdge']>, ParentType, ContextType>;
  pageInfo?: Resolver<ResolversTypes['PageInfo'], ParentType, ContextType>;
};

export type InvoiceEdgeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['InvoiceEdge'] = ResolversParentTypes['InvoiceEdge']> = {
  cursor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  node?: Resolver<ResolversTypes['Invoice'], ParentType, ContextType>;
};

export type ItemResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Item'] = ResolversParentTypes['Item']> = {
  appliesToMode?: Resolver<ResolversTypes['ItemAppliesToMode'], ParentType, ContextType>;
  assignmentScope?: Resolver<ResolversTypes['ItemAssignmentScope'], ParentType, ContextType>;
  category?: Resolver<ResolversTypes['ItemCategory'], ParentType, ContextType>;
  color?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  dateLimits?: Resolver<Array<ResolversTypes['ItemDateLimit']>, ParentType, ContextType>;
  dates?: Resolver<Array<ResolversTypes['EventDate']>, ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  event?: Resolver<ResolversTypes['Event'], ParentType, ContextType>;
  icon?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  quantityLimit?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  quantityLimitMode?: Resolver<ResolversTypes['ItemQuantityLimitMode'], ParentType, ContextType>;
  sortOrder?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ItemStatus'], ParentType, ContextType>;
  targetGuestlists?: Resolver<Array<ResolversTypes['Guestlist']>, ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type ItemDateLimitResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ItemDateLimit'] = ResolversParentTypes['ItemDateLimit']> = {
  eventDate?: Resolver<ResolversTypes['EventDate'], ParentType, ContextType>;
  limit?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export interface JsonScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['JSON'], any> {
  name: 'JSON';
}

export type MutationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = {
  acceptWorkspaceInvitation?: Resolver<ResolversTypes['WorkspaceMembership'], ParentType, ContextType, RequireFields<MutationAcceptWorkspaceInvitationArgs, 'input'>>;
  activateEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationActivateEventArgs, 'eventId'>>;
  addRelatedAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationAddRelatedAttendeeArgs, 'attendeeId' | 'input'>>;
  approveAssignedItems?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationApproveAssignedItemsArgs, 'assignedItemIds'>>;
  approveAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationApproveAttendeeArgs, 'attendeeId'>>;
  approveOrder?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationApproveOrderArgs, 'orderId'>>;
  approveOrderItemRequests?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationApproveOrderItemRequestsArgs, 'assignedItemIds' | 'orderId'>>;
  archiveCustomField?: Resolver<ResolversTypes['CustomField'], ParentType, ContextType, RequireFields<MutationArchiveCustomFieldArgs, 'customFieldId'>>;
  archiveEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationArchiveEventArgs, 'eventId'>>;
  archiveGuestlist?: Resolver<ResolversTypes['Guestlist'], ParentType, ContextType, RequireFields<MutationArchiveGuestlistArgs, 'guestlistId'>>;
  archiveItem?: Resolver<ResolversTypes['Item'], ParentType, ContextType, RequireFields<MutationArchiveItemArgs, 'itemId'>>;
  archivePartner?: Resolver<ResolversTypes['Partner'], ParentType, ContextType, RequireFields<MutationArchivePartnerArgs, 'partnerId'>>;
  archivePartnerContact?: Resolver<ResolversTypes['PartnerContact'], ParentType, ContextType, RequireFields<MutationArchivePartnerContactArgs, 'contactId'>>;
  archiveTemplate?: Resolver<ResolversTypes['Template'], ParentType, ContextType, RequireFields<MutationArchiveTemplateArgs, 'templateId'>>;
  assignItem?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationAssignItemArgs, 'attendeeId' | 'input'>>;
  cancelEmailChange?: Resolver<ResolversTypes['CancelEmailChangePayload'], ParentType, ContextType>;
  cancelEmailChangeByToken?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType, RequireFields<MutationCancelEmailChangeByTokenArgs, 'token'>>;
  cancelWorkspaceSubscription?: Resolver<ResolversTypes['WorkspaceBilling'], ParentType, ContextType, RequireFields<MutationCancelWorkspaceSubscriptionArgs, 'workspaceId'>>;
  changeAttendeeGuestlist?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationChangeAttendeeGuestlistArgs, 'attendeeId' | 'guestlistId'>>;
  changePassword?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType, RequireFields<MutationChangePasswordArgs, 'input'>>;
  changeWorkspaceSubscriptionPlan?: Resolver<ResolversTypes['WorkspaceBilling'], ParentType, ContextType, RequireFields<MutationChangeWorkspaceSubscriptionPlanArgs, 'interval' | 'planKey' | 'workspaceId'>>;
  checkInAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationCheckInAttendeeArgs, 'attendeeId' | 'input'>>;
  clearTemplateAssignment?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationClearTemplateAssignmentArgs, 'eventId' | 'templateType'>>;
  closeOrder?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationCloseOrderArgs, 'orderId'>>;
  completeFileUpload?: Resolver<ResolversTypes['File'], ParentType, ContextType, RequireFields<MutationCompleteFileUploadArgs, 'fileId'>>;
  confirmEmailChange?: Resolver<ResolversTypes['ConfirmEmailChangePayload'], ParentType, ContextType, RequireFields<MutationConfirmEmailChangeArgs, 'token'>>;
  createAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationCreateAttendeeArgs, 'eventId' | 'input'>>;
  createAttendeeRemark?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationCreateAttendeeRemarkArgs, 'attendeeId' | 'input'>>;
  createCustomField?: Resolver<ResolversTypes['CustomField'], ParentType, ContextType, RequireFields<MutationCreateCustomFieldArgs, 'guestlistId' | 'input'>>;
  createEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationCreateEventArgs, 'input' | 'workspaceId'>>;
  createEventDate?: Resolver<ResolversTypes['EventDate'], ParentType, ContextType, RequireFields<MutationCreateEventDateArgs, 'eventId' | 'input'>>;
  createFileUpload?: Resolver<ResolversTypes['CreateFileUploadPayload'], ParentType, ContextType, RequireFields<MutationCreateFileUploadArgs, 'input'>>;
  createGuestlist?: Resolver<ResolversTypes['Guestlist'], ParentType, ContextType, RequireFields<MutationCreateGuestlistArgs, 'eventId' | 'input'>>;
  createItem?: Resolver<ResolversTypes['Item'], ParentType, ContextType, RequireFields<MutationCreateItemArgs, 'eventId' | 'input'>>;
  createOrder?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationCreateOrderArgs, 'eventId' | 'input'>>;
  createPartner?: Resolver<ResolversTypes['Partner'], ParentType, ContextType, RequireFields<MutationCreatePartnerArgs, 'input' | 'workspaceId'>>;
  createPartnerContact?: Resolver<ResolversTypes['PartnerContact'], ParentType, ContextType, RequireFields<MutationCreatePartnerContactArgs, 'input' | 'partnerId'>>;
  createRole?: Resolver<ResolversTypes['Role'], ParentType, ContextType, RequireFields<MutationCreateRoleArgs, 'input' | 'workspaceId'>>;
  createTemplate?: Resolver<ResolversTypes['Template'], ParentType, ContextType, RequireFields<MutationCreateTemplateArgs, 'eventId' | 'input'>>;
  createWorkspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType, RequireFields<MutationCreateWorkspaceArgs, 'input'>>;
  deactivateWorkspace?: Resolver<ResolversTypes['DeactivateWorkspacePayload'], ParentType, ContextType, RequireFields<MutationDeactivateWorkspaceArgs, 'workspaceId'>>;
  declineAssignedItems?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationDeclineAssignedItemsArgs, 'assignedItemIds'>>;
  declineAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationDeclineAttendeeArgs, 'attendeeId'>>;
  declineOrder?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationDeclineOrderArgs, 'orderId'>>;
  declineOrderItemRequests?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationDeclineOrderItemRequestsArgs, 'assignedItemIds' | 'orderId'>>;
  deleteAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationDeleteAttendeeArgs, 'attendeeId'>>;
  deleteAttendeeRemark?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationDeleteAttendeeRemarkArgs, 'remarkId'>>;
  deleteEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationDeleteEventArgs, 'eventId'>>;
  deleteFile?: Resolver<ResolversTypes['File'], ParentType, ContextType, RequireFields<MutationDeleteFileArgs, 'fileId'>>;
  deleteOrder?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteOrderArgs, 'orderId'>>;
  deleteRole?: Resolver<ResolversTypes['Role'], ParentType, ContextType, RequireFields<MutationDeleteRoleArgs, 'roleId'>>;
  disconnectGoogleIdentity?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  grantEventMembership?: Resolver<ResolversTypes['EventMembership'], ParentType, ContextType, RequireFields<MutationGrantEventMembershipArgs, 'input'>>;
  inviteWorkspaceMember?: Resolver<ResolversTypes['InviteWorkspaceMemberPayload'], ParentType, ContextType, RequireFields<MutationInviteWorkspaceMemberArgs, 'input' | 'workspaceId'>>;
  issueAssignedItem?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationIssueAssignedItemArgs, 'assignedItemId'>>;
  issueAssignedItems?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationIssueAssignedItemsArgs, 'assignedItemIds'>>;
  leaveWorkspace?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType, RequireFields<MutationLeaveWorkspaceArgs, 'workspaceId'>>;
  login?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType, RequireFields<MutationLoginArgs, 'input'>>;
  logout?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType>;
  openWorkspaceBillingPortal?: Resolver<ResolversTypes['BillingPortalPayload'], ParentType, ContextType, RequireFields<MutationOpenWorkspaceBillingPortalArgs, 'workspaceId'>>;
  reactivateWorkspaceSubscription?: Resolver<ResolversTypes['WorkspaceBilling'], ParentType, ContextType, RequireFields<MutationReactivateWorkspaceSubscriptionArgs, 'workspaceId'>>;
  regenerateOrderAccessKey?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationRegenerateOrderAccessKeyArgs, 'orderId'>>;
  register?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType, RequireFields<MutationRegisterArgs, 'input'>>;
  removeAssignedItem?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationRemoveAssignedItemArgs, 'assignedItemId'>>;
  removeEventDate?: Resolver<ResolversTypes['ID'], ParentType, ContextType, RequireFields<MutationRemoveEventDateArgs, 'eventDateId'>>;
  removeRelatedAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationRemoveRelatedAttendeeArgs, 'attendeeId' | 'relatedAttendeeId'>>;
  removeWorkspaceMember?: Resolver<ResolversTypes['WorkspaceMember'], ParentType, ContextType, RequireFields<MutationRemoveWorkspaceMemberArgs, 'memberId'>>;
  reopenOrder?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationReopenOrderArgs, 'orderId'>>;
  reorderCustomFields?: Resolver<Array<ResolversTypes['CustomField']>, ParentType, ContextType, RequireFields<MutationReorderCustomFieldsArgs, 'guestlistId' | 'input'>>;
  reorderGuestlists?: Resolver<Array<ResolversTypes['Guestlist']>, ParentType, ContextType, RequireFields<MutationReorderGuestlistsArgs, 'eventId' | 'input'>>;
  reorderItems?: Resolver<Array<ResolversTypes['Item']>, ParentType, ContextType, RequireFields<MutationReorderItemsArgs, 'eventId' | 'input'>>;
  requestEmailChange?: Resolver<ResolversTypes['RequestEmailChangePayload'], ParentType, ContextType, RequireFields<MutationRequestEmailChangeArgs, 'newEmail'>>;
  requestEmailVerification?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType>;
  requestOrderChanges?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationRequestOrderChangesArgs, 'input' | 'orderId'>>;
  requestPasswordReset?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType, RequireFields<MutationRequestPasswordResetArgs, 'input'>>;
  resendOrderInvite?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationResendOrderInviteArgs, 'orderContactId' | 'orderId'>>;
  resetPassword?: Resolver<ResolversTypes['SuccessResponse'], ParentType, ContextType, RequireFields<MutationResetPasswordArgs, 'input'>>;
  restoreAssignedItems?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationRestoreAssignedItemsArgs, 'assignedItemIds'>>;
  restoreAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationRestoreAttendeeArgs, 'attendeeId'>>;
  restoreCustomField?: Resolver<ResolversTypes['CustomField'], ParentType, ContextType, RequireFields<MutationRestoreCustomFieldArgs, 'customFieldId'>>;
  restoreEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationRestoreEventArgs, 'eventId'>>;
  restoreGuestlist?: Resolver<ResolversTypes['Guestlist'], ParentType, ContextType, RequireFields<MutationRestoreGuestlistArgs, 'guestlistId'>>;
  restoreItem?: Resolver<ResolversTypes['Item'], ParentType, ContextType, RequireFields<MutationRestoreItemArgs, 'itemId'>>;
  restoreOrderItemRequests?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationRestoreOrderItemRequestsArgs, 'assignedItemIds' | 'orderId'>>;
  restorePartner?: Resolver<ResolversTypes['Partner'], ParentType, ContextType, RequireFields<MutationRestorePartnerArgs, 'partnerId'>>;
  restorePartnerContact?: Resolver<ResolversTypes['PartnerContact'], ParentType, ContextType, RequireFields<MutationRestorePartnerContactArgs, 'contactId'>>;
  restoreRole?: Resolver<ResolversTypes['Role'], ParentType, ContextType, RequireFields<MutationRestoreRoleArgs, 'roleId'>>;
  restoreTemplate?: Resolver<ResolversTypes['Template'], ParentType, ContextType, RequireFields<MutationRestoreTemplateArgs, 'templateId'>>;
  restoreWorkspace?: Resolver<ResolversTypes['RestoreWorkspacePayload'], ParentType, ContextType, RequireFields<MutationRestoreWorkspaceArgs, 'workspaceId'>>;
  revealOrderPortalLink?: Resolver<ResolversTypes['RevealOrderPortalLinkPayload'], ParentType, ContextType, RequireFields<MutationRevealOrderPortalLinkArgs, 'orderId'>>;
  revokeAllOtherSessions?: Resolver<ResolversTypes['RevokeAllOtherSessionsPayload'], ParentType, ContextType>;
  revokeAssignedItems?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationRevokeAssignedItemsArgs, 'assignedItemIds'>>;
  revokeEventMembership?: Resolver<ResolversTypes['ID'], ParentType, ContextType, RequireFields<MutationRevokeEventMembershipArgs, 'eventMembershipId'>>;
  revokeOrderItemRequests?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationRevokeOrderItemRequestsArgs, 'assignedItemIds' | 'orderId'>>;
  revokeOrderPortal?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationRevokeOrderPortalArgs, 'orderId'>>;
  revokeSession?: Resolver<ResolversTypes['RevokeSessionPayload'], ParentType, ContextType, RequireFields<MutationRevokeSessionArgs, 'sessionId'>>;
  revokeWorkspaceInvitation?: Resolver<ResolversTypes['WorkspaceInvitation'], ParentType, ContextType, RequireFields<MutationRevokeWorkspaceInvitationArgs, 'invitationId'>>;
  sendAttendeeTemplateEmail?: Resolver<ResolversTypes['SendAttendeeTemplateEmailResult'], ParentType, ContextType, RequireFields<MutationSendAttendeeTemplateEmailArgs, 'attendeeId' | 'templateId'>>;
  sendOrder?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationSendOrderArgs, 'orderId'>>;
  setAttendeeCustomFieldValues?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationSetAttendeeCustomFieldValuesArgs, 'attendeeId' | 'input'>>;
  setEventImage?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationSetEventImageArgs, 'eventId'>>;
  setPrimaryPartnerContact?: Resolver<ResolversTypes['PartnerContact'], ParentType, ContextType, RequireFields<MutationSetPrimaryPartnerContactArgs, 'contactId'>>;
  setTemplateAssignment?: Resolver<ResolversTypes['TemplateAssignment'], ParentType, ContextType, RequireFields<MutationSetTemplateAssignmentArgs, 'eventId' | 'input'>>;
  setUserAvatar?: Resolver<ResolversTypes['User'], ParentType, ContextType, Partial<MutationSetUserAvatarArgs>>;
  setWorkspaceLogo?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType, RequireFields<MutationSetWorkspaceLogoArgs, 'workspaceId'>>;
  startWorkspaceCheckout?: Resolver<ResolversTypes['CheckoutSessionPayload'], ParentType, ContextType, RequireFields<MutationStartWorkspaceCheckoutArgs, 'interval' | 'planKey' | 'workspaceId'>>;
  transferWorkspaceOwnership?: Resolver<ResolversTypes['TransferWorkspaceOwnershipPayload'], ParentType, ContextType, RequireFields<MutationTransferWorkspaceOwnershipArgs, 'demoteCallerToRoleId' | 'targetMembershipId' | 'workspaceId'>>;
  undoAttendeeCheckIn?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationUndoAttendeeCheckInArgs, 'attendeeId'>>;
  undoIssueAssignedItem?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationUndoIssueAssignedItemArgs, 'assignedItemId'>>;
  undoIssueAssignedItems?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationUndoIssueAssignedItemsArgs, 'assignedItemIds'>>;
  updateAttendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationUpdateAttendeeArgs, 'attendeeId' | 'input'>>;
  updateAttendeeRemark?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType, RequireFields<MutationUpdateAttendeeRemarkArgs, 'input' | 'remarkId'>>;
  updateCustomField?: Resolver<ResolversTypes['CustomField'], ParentType, ContextType, RequireFields<MutationUpdateCustomFieldArgs, 'customFieldId' | 'input'>>;
  updateEmailPreferences?: Resolver<Array<ResolversTypes['EmailPreference']>, ParentType, ContextType, RequireFields<MutationUpdateEmailPreferencesArgs, 'input'>>;
  updateEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationUpdateEventArgs, 'eventId' | 'input'>>;
  updateEventDate?: Resolver<ResolversTypes['EventDate'], ParentType, ContextType, RequireFields<MutationUpdateEventDateArgs, 'eventDateId' | 'input'>>;
  updateGuestlist?: Resolver<ResolversTypes['Guestlist'], ParentType, ContextType, RequireFields<MutationUpdateGuestlistArgs, 'guestlistId' | 'input'>>;
  updateItem?: Resolver<ResolversTypes['Item'], ParentType, ContextType, RequireFields<MutationUpdateItemArgs, 'input' | 'itemId'>>;
  updateMe?: Resolver<ResolversTypes['User'], ParentType, ContextType, RequireFields<MutationUpdateMeArgs, 'input'>>;
  updateOrder?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationUpdateOrderArgs, 'input' | 'orderId'>>;
  updatePartner?: Resolver<ResolversTypes['Partner'], ParentType, ContextType, RequireFields<MutationUpdatePartnerArgs, 'input' | 'partnerId'>>;
  updatePartnerContact?: Resolver<ResolversTypes['PartnerContact'], ParentType, ContextType, RequireFields<MutationUpdatePartnerContactArgs, 'contactId' | 'input'>>;
  updateRole?: Resolver<ResolversTypes['Role'], ParentType, ContextType, RequireFields<MutationUpdateRoleArgs, 'input' | 'roleId'>>;
  updateRolePermissions?: Resolver<ResolversTypes['Role'], ParentType, ContextType, RequireFields<MutationUpdateRolePermissionsArgs, 'permissionKeys' | 'roleId'>>;
  updateTemplate?: Resolver<ResolversTypes['Template'], ParentType, ContextType, RequireFields<MutationUpdateTemplateArgs, 'input' | 'templateId'>>;
  updateWorkspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType, RequireFields<MutationUpdateWorkspaceArgs, 'input' | 'workspaceId'>>;
  updateWorkspaceMember?: Resolver<ResolversTypes['WorkspaceMember'], ParentType, ContextType, RequireFields<MutationUpdateWorkspaceMemberArgs, 'input' | 'memberId'>>;
  updateWorkspaceMemberRole?: Resolver<ResolversTypes['WorkspaceMember'], ParentType, ContextType, RequireFields<MutationUpdateWorkspaceMemberRoleArgs, 'memberId' | 'roleId'>>;
  verifyEmail?: Resolver<ResolversTypes['VerifyEmailPayload'], ParentType, ContextType, RequireFields<MutationVerifyEmailArgs, 'token'>>;
};

export type OrderResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Order'] = ResolversParentTypes['Order']> = {
  allowEditsAfterSubmit?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  approvalMode?: Resolver<ResolversTypes['OrderApprovalMode'], ParentType, ContextType>;
  approvedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  attendees?: Resolver<Array<ResolversTypes['Attendee']>, ParentType, ContextType>;
  badges?: Resolver<ResolversTypes['OrderDerivedBadges'], ParentType, ContextType>;
  changesRequestedMessage?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  closedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  contacts?: Resolver<Array<ResolversTypes['OrderContact']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  deadlineAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  declinedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  displayCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  displayNumber?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  event?: Resolver<ResolversTypes['Event'], ParentType, ContextType>;
  guestlistAccess?: Resolver<Array<ResolversTypes['Guestlist']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  instructions?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  itemAllocations?: Resolver<Array<ResolversTypes['OrderItemAllocation']>, ParentType, ContextType>;
  itemRequests?: Resolver<Array<ResolversTypes['OrderItemRequest']>, ParentType, ContextType, RequireFields<OrderItemRequestsArgs, 'scope'>>;
  maxAttendees?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  partner?: Resolver<ResolversTypes['Partner'], ParentType, ContextType>;
  pendingCounts?: Resolver<ResolversTypes['OrderPendingCounts'], ParentType, ContextType>;
  portalActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  portalLastOpenedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  portalTemplate?: Resolver<Maybe<ResolversTypes['Template']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['OrderStatus'], ParentType, ContextType>;
  submittedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type OrderAllocationCountersResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrderAllocationCounters'] = ResolversParentTypes['OrderAllocationCounters']> = {
  approved?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pending?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  remaining?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  requested?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type OrderContactResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrderContact'] = ResolversParentTypes['OrderContact']> = {
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  inviteSentAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  isPrimary?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  partnerContactId?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  recipientEmail?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  recipientName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type OrderDerivedBadgesResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrderDerivedBadges'] = ResolversParentTypes['OrderDerivedBadges']> = {
  hasDeclinedRows?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  locked?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  needsPartnerChanges?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  overdue?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  partiallyApproved?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  pendingReview?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  portalOpened?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type OrderItemAllocationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrderItemAllocation'] = ResolversParentTypes['OrderItemAllocation']> = {
  counters?: Resolver<ResolversTypes['OrderAllocationCounters'], ParentType, ContextType>;
  eventDate?: Resolver<Maybe<ResolversTypes['EventDate']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  item?: Resolver<ResolversTypes['Item'], ParentType, ContextType>;
  limit?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  scope?: Resolver<ResolversTypes['ItemRequestScope'], ParentType, ContextType>;
};

export type OrderItemRequestResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrderItemRequest'] = ResolversParentTypes['OrderItemRequest']> = {
  assignedItem?: Resolver<ResolversTypes['AssignedItem'], ParentType, ContextType>;
  attendee?: Resolver<Maybe<ResolversTypes['Attendee']>, ParentType, ContextType>;
  scope?: Resolver<ResolversTypes['ItemRequestScope'], ParentType, ContextType>;
};

export type OrderPendingCountsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrderPendingCounts'] = ResolversParentTypes['OrderPendingCounts']> = {
  pendingAttendeeItems?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pendingAttendees?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pendingOrderItems?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type PageInfoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PageInfo'] = ResolversParentTypes['PageInfo']> = {
  endCursor?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  hasNextPage?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type PartnerResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Partner'] = ResolversParentTypes['Partner']> = {
  contacts?: Resolver<Array<ResolversTypes['PartnerContact']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  emailDomain?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  notes?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  phone?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['PartnerStatus'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['PartnerType'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  website?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type PartnerContactResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PartnerContact'] = ResolversParentTypes['PartnerContact']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  email?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isPrimary?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  lastName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  notes?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  phone?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  role?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['PartnerContactStatus'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type PermissionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Permission'] = ResolversParentTypes['Permission']> = {
  category?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  description?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  key?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type PlanResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Plan'] = ResolversParentTypes['Plan']> = {
  currency?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  displayName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  features?: Resolver<ResolversTypes['PlanFeatures'], ParentType, ContextType>;
  key?: Resolver<ResolversTypes['PlanKey'], ParentType, ContextType>;
  limits?: Resolver<ResolversTypes['PlanLimits'], ParentType, ContextType>;
  monthlyPriceCents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  yearlyMonthlyPriceCents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type PlanDowngradeOverrunResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PlanDowngradeOverrun'] = ResolversParentTypes['PlanDowngradeOverrun']> = {
  targetPlanKey?: Resolver<ResolversTypes['PlanKey'], ParentType, ContextType>;
  violations?: Resolver<Array<ResolversTypes['PlanDowngradeOverrunViolation']>, ParentType, ContextType>;
  workspaceId?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
};

export type PlanDowngradeOverrunViolationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PlanDowngradeOverrunViolation'] = ResolversParentTypes['PlanDowngradeOverrunViolation']> = {
  current?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  resource?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  targetLimit?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type PlanFeaturesResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PlanFeatures'] = ResolversParentTypes['PlanFeatures']> = {
  advancedAccessZones?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  advancedAnalytics?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  advancedAuditLog?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  advancedExports?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  advancedOrderForms?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  advancedRolesAndPermissions?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  apiAccess?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  approvalWorkflows?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  auditExport?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  basicAnalytics?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  basicCheckIn?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  basicQrCodes?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  communitySupport?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  csvImportExport?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  customDomain?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  customEventBranding?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  customFields?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  customIntegrations?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  customSenderName?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  customSla?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  dataProcessingReview?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  dedicatedOnboarding?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  dedicatedSupport?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  duplicateDetection?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  emailConfirmations?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  extendedAuditRetention?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  guestlistFilters?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  hardwareSupport?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  multiTeamPortals?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  multiVenue?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  prioritySupport?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  reusableTemplates?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  runsheetBrandingRequired?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  segmentedEmails?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  sso?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  standardSupport?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  webhooksIntegrations?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type PlanLimitsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PlanLimits'] = ResolversParentTypes['PlanLimits']> = {
  activeEvents?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  attendeesPerEvent?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  guestlistsPerEvent?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  partnerOrdersPerEvent?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  workspaceUsers?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
};

export type QueryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = {
  attendee?: Resolver<Maybe<ResolversTypes['Attendee']>, ParentType, ContextType, RequireFields<QueryAttendeeArgs, 'id'>>;
  attendeeActivity?: Resolver<ResolversTypes['ActivityConnection'], ParentType, ContextType, RequireFields<QueryAttendeeActivityArgs, 'attendeeId'>>;
  attendeeByDisplayNumber?: Resolver<Maybe<ResolversTypes['Attendee']>, ParentType, ContextType, RequireFields<QueryAttendeeByDisplayNumberArgs, 'displayNumber' | 'eventId'>>;
  event?: Resolver<Maybe<ResolversTypes['Event']>, ParentType, ContextType, RequireFields<QueryEventArgs, 'id'>>;
  eventBySlug?: Resolver<Maybe<ResolversTypes['Event']>, ParentType, ContextType, RequireFields<QueryEventBySlugArgs, 'eventSlug' | 'workspaceSlug'>>;
  eventDates?: Resolver<Array<ResolversTypes['EventDate']>, ParentType, ContextType, RequireFields<QueryEventDatesArgs, 'eventId'>>;
  eventMemberOptions?: Resolver<Array<ResolversTypes['EventMemberOption']>, ParentType, ContextType, RequireFields<QueryEventMemberOptionsArgs, 'eventId'>>;
  eventMemberships?: Resolver<Array<ResolversTypes['EventMembership']>, ParentType, ContextType, RequireFields<QueryEventMembershipsArgs, 'workspaceId'>>;
  eventRoleOptions?: Resolver<Array<ResolversTypes['EventRoleOption']>, ParentType, ContextType, RequireFields<QueryEventRoleOptionsArgs, 'eventId'>>;
  events?: Resolver<ResolversTypes['EventsConnection'], ParentType, ContextType, RequireFields<QueryEventsArgs, 'workspaceSlug'>>;
  file?: Resolver<Maybe<ResolversTypes['File']>, ParentType, ContextType, RequireFields<QueryFileArgs, 'id'>>;
  guestlist?: Resolver<Maybe<ResolversTypes['Guestlist']>, ParentType, ContextType, RequireFields<QueryGuestlistArgs, 'id'>>;
  guestlists?: Resolver<Array<ResolversTypes['Guestlist']>, ParentType, ContextType, RequireFields<QueryGuestlistsArgs, 'eventId'>>;
  invitationByToken?: Resolver<Maybe<ResolversTypes['WorkspaceInvitationPreview']>, ParentType, ContextType, RequireFields<QueryInvitationByTokenArgs, 'token'>>;
  item?: Resolver<Maybe<ResolversTypes['Item']>, ParentType, ContextType, RequireFields<QueryItemArgs, 'id'>>;
  me?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  myActiveSessions?: Resolver<Array<ResolversTypes['AuthSessionInfo']>, ParentType, ContextType>;
  myEmailPreferences?: Resolver<Array<ResolversTypes['EmailPreference']>, ParentType, ContextType>;
  myWorkspaces?: Resolver<Array<ResolversTypes['WorkspaceMembership']>, ParentType, ContextType>;
  order?: Resolver<Maybe<ResolversTypes['Order']>, ParentType, ContextType, RequireFields<QueryOrderArgs, 'id'>>;
  orderTemplatePreview?: Resolver<ResolversTypes['TemplatePreviewResult'], ParentType, ContextType, RequireFields<QueryOrderTemplatePreviewArgs, 'orderId' | 'templateId'>>;
  orders?: Resolver<Array<ResolversTypes['Order']>, ParentType, ContextType, RequireFields<QueryOrdersArgs, 'eventId'>>;
  partner?: Resolver<Maybe<ResolversTypes['Partner']>, ParentType, ContextType, RequireFields<QueryPartnerArgs, 'id'>>;
  partnerActivity?: Resolver<ResolversTypes['ActivityConnection'], ParentType, ContextType, RequireFields<QueryPartnerActivityArgs, 'partnerId'>>;
  partners?: Resolver<Array<ResolversTypes['Partner']>, ParentType, ContextType, RequireFields<QueryPartnersArgs, 'workspaceId'>>;
  permissionCatalog?: Resolver<Array<ResolversTypes['Permission']>, ParentType, ContextType, RequireFields<QueryPermissionCatalogArgs, 'workspaceId'>>;
  planCatalog?: Resolver<Array<ResolversTypes['Plan']>, ParentType, ContextType>;
  planDowngradeOverrun?: Resolver<ResolversTypes['PlanDowngradeOverrun'], ParentType, ContextType, RequireFields<QueryPlanDowngradeOverrunArgs, 'targetPlanKey' | 'workspaceId'>>;
  restorableWorkspace?: Resolver<Maybe<ResolversTypes['Workspace']>, ParentType, ContextType, RequireFields<QueryRestorableWorkspaceArgs, 'workspaceId'>>;
  role?: Resolver<Maybe<ResolversTypes['Role']>, ParentType, ContextType, RequireFields<QueryRoleArgs, 'roleId' | 'workspaceId'>>;
  roles?: Resolver<Array<ResolversTypes['Role']>, ParentType, ContextType, RequireFields<QueryRolesArgs, 'includeDeleted' | 'workspaceId'>>;
  template?: Resolver<Maybe<ResolversTypes['Template']>, ParentType, ContextType, RequireFields<QueryTemplateArgs, 'id'>>;
  templateAssignments?: Resolver<Array<ResolversTypes['TemplateAssignment']>, ParentType, ContextType, RequireFields<QueryTemplateAssignmentsArgs, 'eventId' | 'templateType'>>;
  templatePreview?: Resolver<ResolversTypes['TemplatePreviewResult'], ParentType, ContextType, RequireFields<QueryTemplatePreviewArgs, 'attendeeId' | 'templateId'>>;
  workspace?: Resolver<Maybe<ResolversTypes['Workspace']>, ParentType, ContextType, Partial<QueryWorkspaceArgs>>;
  workspaceActivity?: Resolver<ResolversTypes['ActivityConnection'], ParentType, ContextType, RequireFields<QueryWorkspaceActivityArgs, 'workspaceId'>>;
  workspaceBilling?: Resolver<ResolversTypes['WorkspaceBilling'], ParentType, ContextType, RequireFields<QueryWorkspaceBillingArgs, 'workspaceId'>>;
  workspaceBillingInvoices?: Resolver<ResolversTypes['InvoiceConnection'], ParentType, ContextType, RequireFields<QueryWorkspaceBillingInvoicesArgs, 'workspaceId'>>;
  workspaceBillingUsage?: Resolver<ResolversTypes['WorkspaceBillingUsage'], ParentType, ContextType, RequireFields<QueryWorkspaceBillingUsageArgs, 'workspaceId'>>;
  workspaceBySlug?: Resolver<Maybe<ResolversTypes['Workspace']>, ParentType, ContextType, RequireFields<QueryWorkspaceBySlugArgs, 'slug'>>;
  workspaceInvitations?: Resolver<Array<ResolversTypes['WorkspaceInvitation']>, ParentType, ContextType, RequireFields<QueryWorkspaceInvitationsArgs, 'includeAccepted' | 'includeRevoked' | 'workspaceId'>>;
  workspaceMember?: Resolver<Maybe<ResolversTypes['WorkspaceMember']>, ParentType, ContextType, RequireFields<QueryWorkspaceMemberArgs, 'memberId' | 'workspaceId'>>;
  workspaceMembers?: Resolver<Array<ResolversTypes['WorkspaceMember']>, ParentType, ContextType, RequireFields<QueryWorkspaceMembersArgs, 'workspaceId'>>;
};

export type RelatedAttendeeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RelatedAttendee'] = ResolversParentTypes['RelatedAttendee']> = {
  attendee?: Resolver<ResolversTypes['Attendee'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  relationType?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type RequestEmailChangePayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RequestEmailChangePayload'] = ResolversParentTypes['RequestEmailChangePayload']> = {
  request?: Resolver<ResolversTypes['EmailChangeRequest'], ParentType, ContextType>;
};

export type RestoreWorkspacePayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RestoreWorkspacePayload'] = ResolversParentTypes['RestoreWorkspacePayload']> = {
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
};

export type RevealOrderPortalLinkPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RevealOrderPortalLinkPayload'] = ResolversParentTypes['RevealOrderPortalLinkPayload']> = {
  portalUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type RevokeAllOtherSessionsPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RevokeAllOtherSessionsPayload'] = ResolversParentTypes['RevokeAllOtherSessionsPayload']> = {
  revokedCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type RevokeSessionPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RevokeSessionPayload'] = ResolversParentTypes['RevokeSessionPayload']> = {
  signedOutCurrent?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type RoleResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Role'] = ResolversParentTypes['Role']> = {
  assignedEventMemberships?: Resolver<ResolversTypes['EventMembershipConnection'], ParentType, ContextType, Partial<RoleAssignedEventMembershipsArgs>>;
  assignedInvitations?: Resolver<ResolversTypes['WorkspaceInvitationConnection'], ParentType, ContextType, Partial<RoleAssignedInvitationsArgs>>;
  assignedMemberCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  assignedMembers?: Resolver<ResolversTypes['WorkspaceMemberConnection'], ParentType, ContextType, Partial<RoleAssignedMembersArgs>>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isDeleted?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  isSystem?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  key?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  permissions?: Resolver<Array<ResolversTypes['Permission']>, ParentType, ContextType>;
  scope?: Resolver<ResolversTypes['RoleScope'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type SendAttendeeTemplateEmailResultResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SendAttendeeTemplateEmailResult'] = ResolversParentTypes['SendAttendeeTemplateEmailResult']> = {
  emailId?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
  message?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['SendAttendeeTemplateEmailStatus'], ParentType, ContextType>;
};

export type SubscriptionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Subscription'] = ResolversParentTypes['Subscription']> = {
  _empty?: SubscriptionResolver<Maybe<ResolversTypes['String']>, "_empty", ParentType, ContextType>;
};

export type SuccessResponseResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SuccessResponse'] = ResolversParentTypes['SuccessResponse']> = {
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type TemplateResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Template'] = ResolversParentTypes['Template']> = {
  content?: Resolver<ResolversTypes['JSON'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  event?: Resolver<ResolversTypes['Event'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  referencedByCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TemplateStatus'], ParentType, ContextType>;
  styleConfiguration?: Resolver<Maybe<ResolversTypes['JSON']>, ParentType, ContextType>;
  subject?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  type?: Resolver<ResolversTypes['TemplateType'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type TemplateAssignmentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TemplateAssignment'] = ResolversParentTypes['TemplateAssignment']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  guestlist?: Resolver<Maybe<ResolversTypes['Guestlist']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  mode?: Resolver<ResolversTypes['AssignmentMode'], ParentType, ContextType>;
  template?: Resolver<Maybe<ResolversTypes['Template']>, ParentType, ContextType>;
  templateType?: Resolver<ResolversTypes['TemplateType'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type TemplatePreviewResultResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TemplatePreviewResult'] = ResolversParentTypes['TemplatePreviewResult']> = {
  message?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  model?: Resolver<Maybe<ResolversTypes['JSON']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TemplatePreviewStatus'], ParentType, ContextType>;
  subject?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type TransferWorkspaceOwnershipPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TransferWorkspaceOwnershipPayload'] = ResolversParentTypes['TransferWorkspaceOwnershipPayload']> = {
  newOwner?: Resolver<ResolversTypes['WorkspaceMember'], ParentType, ContextType>;
  previousOwner?: Resolver<ResolversTypes['WorkspaceMember'], ParentType, ContextType>;
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
};

export type UploadHeaderResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['UploadHeader'] = ResolversParentTypes['UploadHeader']> = {
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  value?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type UserResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['User'] = ResolversParentTypes['User']> = {
  avatar?: Resolver<Maybe<ResolversTypes['File']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  emailVerifiedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  firstName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  googleIdentity?: Resolver<Maybe<ResolversTypes['GoogleIdentity']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  language?: Resolver<ResolversTypes['Language'], ParentType, ContextType>;
  lastName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  pendingEmailChange?: Resolver<Maybe<ResolversTypes['EmailChangeRequest']>, ParentType, ContextType>;
  timezone?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type VerifyEmailPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['VerifyEmailPayload'] = ResolversParentTypes['VerifyEmailPayload']> = {
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  user?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
};

export type WorkspaceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Workspace'] = ResolversParentTypes['Workspace']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  deactivatedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  deactivatedBy?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  defaultLocale?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  defaultTimezone?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  logo?: Resolver<Maybe<ResolversTypes['File']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  permissions?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  role?: Resolver<Maybe<ResolversTypes['Role']>, ParentType, ContextType>;
  slug?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  startOfWeek?: Resolver<Maybe<ResolversTypes['WorkspaceStartOfWeek']>, ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type WorkspaceBillingResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceBilling'] = ResolversParentTypes['WorkspaceBilling']> = {
  billingEmail?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  billingInterval?: Resolver<Maybe<ResolversTypes['BillingInterval']>, ParentType, ContextType>;
  cancelAtPeriodEnd?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  currentPeriodEnd?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  defaultPaymentMethod?: Resolver<Maybe<ResolversTypes['BillingPaymentMethod']>, ParentType, ContextType>;
  lastSyncedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  nextPaymentAttemptAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  overLimit?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  pendingEffectiveAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  pendingInterval?: Resolver<Maybe<ResolversTypes['BillingInterval']>, ParentType, ContextType>;
  pendingPlanKey?: Resolver<Maybe<ResolversTypes['PlanKey']>, ParentType, ContextType>;
  planKey?: Resolver<ResolversTypes['PlanKey'], ParentType, ContextType>;
  subscriptionStatus?: Resolver<ResolversTypes['SubscriptionStatus'], ParentType, ContextType>;
  workspaceId?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
};

export type WorkspaceBillingUsageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceBillingUsage'] = ResolversParentTypes['WorkspaceBillingUsage']> = {
  activeEventsLimit?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  activeEventsUsed?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  attendeesPerEventLimit?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  guestlistsPerEventLimit?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  largestEventAttendeesUsed?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  largestEventGuestlistsUsed?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  largestEventName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  largestEventPartnerOrdersUsed?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  partnerOrdersPerEventLimit?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  usagePeriodStart?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  workspaceId?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  workspaceUsersLimit?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  workspaceUsersUsed?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type WorkspaceInvitationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceInvitation'] = ResolversParentTypes['WorkspaceInvitation']> = {
  acceptedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  acceptedBy?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  eventAccessSummary?: Resolver<ResolversTypes['EventAccessSummary'], ParentType, ContextType>;
  eventGrants?: Resolver<Array<ResolversTypes['WorkspaceInvitationEventGrant']>, ParentType, ContextType>;
  expiresAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  invitedBy?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  revokedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['WorkspaceInvitationStatus'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
};

export type WorkspaceInvitationConnectionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceInvitationConnection'] = ResolversParentTypes['WorkspaceInvitationConnection']> = {
  edges?: Resolver<Array<ResolversTypes['WorkspaceInvitationEdge']>, ParentType, ContextType>;
  pageInfo?: Resolver<ResolversTypes['PageInfo'], ParentType, ContextType>;
  totalCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type WorkspaceInvitationEdgeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceInvitationEdge'] = ResolversParentTypes['WorkspaceInvitationEdge']> = {
  cursor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  node?: Resolver<ResolversTypes['WorkspaceInvitation'], ParentType, ContextType>;
};

export type WorkspaceInvitationEventGrantResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceInvitationEventGrant'] = ResolversParentTypes['WorkspaceInvitationEventGrant']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  event?: Resolver<ResolversTypes['Event'], ParentType, ContextType>;
  grantedBy?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
};

export type WorkspaceInvitationPreviewResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceInvitationPreview'] = ResolversParentTypes['WorkspaceInvitationPreview']> = {
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  expiresAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  invitedBy?: Resolver<ResolversTypes['InvitationUser'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['WorkspaceInvitationStatus'], ParentType, ContextType>;
  workspace?: Resolver<ResolversTypes['InvitationWorkspace'], ParentType, ContextType>;
};

export type WorkspaceMemberResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceMember'] = ResolversParentTypes['WorkspaceMember']> = {
  activity?: Resolver<ResolversTypes['ActivityConnection'], ParentType, ContextType, Partial<WorkspaceMemberActivityArgs>>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  eventAccessSummary?: Resolver<ResolversTypes['EventAccessSummary'], ParentType, ContextType>;
  eventMemberships?: Resolver<Array<ResolversTypes['EventMembership']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  invitedBy?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  joinedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  removedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['WorkspaceMembershipStatus'], ParentType, ContextType>;
  title?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
};

export type WorkspaceMemberConnectionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceMemberConnection'] = ResolversParentTypes['WorkspaceMemberConnection']> = {
  edges?: Resolver<Array<ResolversTypes['WorkspaceMemberEdge']>, ParentType, ContextType>;
  pageInfo?: Resolver<ResolversTypes['PageInfo'], ParentType, ContextType>;
  totalCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type WorkspaceMemberEdgeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceMemberEdge'] = ResolversParentTypes['WorkspaceMemberEdge']> = {
  cursor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  node?: Resolver<ResolversTypes['WorkspaceMember'], ParentType, ContextType>;
};

export type WorkspaceMembershipResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WorkspaceMembership'] = ResolversParentTypes['WorkspaceMembership']> = {
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  joinedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['WorkspaceMembershipStatus'], ParentType, ContextType>;
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  workspace?: Resolver<ResolversTypes['Workspace'], ParentType, ContextType>;
};

export type Resolvers<ContextType = GraphQLContext> = {
  ActivityConnection?: ActivityConnectionResolvers<ContextType>;
  ActivityEdge?: ActivityEdgeResolvers<ContextType>;
  ActivityLogEntry?: ActivityLogEntryResolvers<ContextType>;
  AssignedItem?: AssignedItemResolvers<ContextType>;
  Attendee?: AttendeeResolvers<ContextType>;
  AttendeeConnection?: AttendeeConnectionResolvers<ContextType>;
  AttendeeCustomFieldValue?: AttendeeCustomFieldValueResolvers<ContextType>;
  AttendeeEdge?: AttendeeEdgeResolvers<ContextType>;
  AttendeeRemark?: AttendeeRemarkResolvers<ContextType>;
  AttendeeStatusCount?: AttendeeStatusCountResolvers<ContextType>;
  AuthSessionInfo?: AuthSessionInfoResolvers<ContextType>;
  BillingPaymentMethod?: BillingPaymentMethodResolvers<ContextType>;
  BillingPortalPayload?: BillingPortalPayloadResolvers<ContextType>;
  CancelEmailChangePayload?: CancelEmailChangePayloadResolvers<ContextType>;
  CheckIn?: CheckInResolvers<ContextType>;
  CheckInRosterConnection?: CheckInRosterConnectionResolvers<ContextType>;
  CheckInRosterEdge?: CheckInRosterEdgeResolvers<ContextType>;
  CheckInRosterFacets?: CheckInRosterFacetsResolvers<ContextType>;
  CheckInRosterItemSummary?: CheckInRosterItemSummaryResolvers<ContextType>;
  CheckoutSessionPayload?: CheckoutSessionPayloadResolvers<ContextType>;
  ConfirmEmailChangePayload?: ConfirmEmailChangePayloadResolvers<ContextType>;
  CreateFileUploadPayload?: CreateFileUploadPayloadResolvers<ContextType>;
  CustomField?: CustomFieldResolvers<ContextType>;
  DateTime?: GraphQLScalarType;
  DeactivateWorkspacePayload?: DeactivateWorkspacePayloadResolvers<ContextType>;
  EmailChangeRequest?: EmailChangeRequestResolvers<ContextType>;
  EmailPreference?: EmailPreferenceResolvers<ContextType>;
  Event?: EventResolvers<ContextType>;
  EventAccessSummary?: EventAccessSummaryResolvers<ContextType>;
  EventDate?: EventDateResolvers<ContextType>;
  EventMemberOption?: EventMemberOptionResolvers<ContextType>;
  EventMembership?: EventMembershipResolvers<ContextType>;
  EventMembershipConnection?: EventMembershipConnectionResolvers<ContextType>;
  EventMembershipEdge?: EventMembershipEdgeResolvers<ContextType>;
  EventRoleOption?: EventRoleOptionResolvers<ContextType>;
  EventsConnection?: EventsConnectionResolvers<ContextType>;
  EventsEdge?: EventsEdgeResolvers<ContextType>;
  File?: FileResolvers<ContextType>;
  GoogleIdentity?: GoogleIdentityResolvers<ContextType>;
  Guestlist?: GuestlistResolvers<ContextType>;
  InvitationUser?: InvitationUserResolvers<ContextType>;
  InvitationWorkspace?: InvitationWorkspaceResolvers<ContextType>;
  InviteWorkspaceMemberPayload?: InviteWorkspaceMemberPayloadResolvers<ContextType>;
  Invoice?: InvoiceResolvers<ContextType>;
  InvoiceConnection?: InvoiceConnectionResolvers<ContextType>;
  InvoiceEdge?: InvoiceEdgeResolvers<ContextType>;
  Item?: ItemResolvers<ContextType>;
  ItemDateLimit?: ItemDateLimitResolvers<ContextType>;
  JSON?: GraphQLScalarType;
  Mutation?: MutationResolvers<ContextType>;
  Order?: OrderResolvers<ContextType>;
  OrderAllocationCounters?: OrderAllocationCountersResolvers<ContextType>;
  OrderContact?: OrderContactResolvers<ContextType>;
  OrderDerivedBadges?: OrderDerivedBadgesResolvers<ContextType>;
  OrderItemAllocation?: OrderItemAllocationResolvers<ContextType>;
  OrderItemRequest?: OrderItemRequestResolvers<ContextType>;
  OrderPendingCounts?: OrderPendingCountsResolvers<ContextType>;
  PageInfo?: PageInfoResolvers<ContextType>;
  Partner?: PartnerResolvers<ContextType>;
  PartnerContact?: PartnerContactResolvers<ContextType>;
  Permission?: PermissionResolvers<ContextType>;
  Plan?: PlanResolvers<ContextType>;
  PlanDowngradeOverrun?: PlanDowngradeOverrunResolvers<ContextType>;
  PlanDowngradeOverrunViolation?: PlanDowngradeOverrunViolationResolvers<ContextType>;
  PlanFeatures?: PlanFeaturesResolvers<ContextType>;
  PlanLimits?: PlanLimitsResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  RelatedAttendee?: RelatedAttendeeResolvers<ContextType>;
  RequestEmailChangePayload?: RequestEmailChangePayloadResolvers<ContextType>;
  RestoreWorkspacePayload?: RestoreWorkspacePayloadResolvers<ContextType>;
  RevealOrderPortalLinkPayload?: RevealOrderPortalLinkPayloadResolvers<ContextType>;
  RevokeAllOtherSessionsPayload?: RevokeAllOtherSessionsPayloadResolvers<ContextType>;
  RevokeSessionPayload?: RevokeSessionPayloadResolvers<ContextType>;
  Role?: RoleResolvers<ContextType>;
  SendAttendeeTemplateEmailResult?: SendAttendeeTemplateEmailResultResolvers<ContextType>;
  Subscription?: SubscriptionResolvers<ContextType>;
  SuccessResponse?: SuccessResponseResolvers<ContextType>;
  Template?: TemplateResolvers<ContextType>;
  TemplateAssignment?: TemplateAssignmentResolvers<ContextType>;
  TemplatePreviewResult?: TemplatePreviewResultResolvers<ContextType>;
  TransferWorkspaceOwnershipPayload?: TransferWorkspaceOwnershipPayloadResolvers<ContextType>;
  UploadHeader?: UploadHeaderResolvers<ContextType>;
  User?: UserResolvers<ContextType>;
  VerifyEmailPayload?: VerifyEmailPayloadResolvers<ContextType>;
  Workspace?: WorkspaceResolvers<ContextType>;
  WorkspaceBilling?: WorkspaceBillingResolvers<ContextType>;
  WorkspaceBillingUsage?: WorkspaceBillingUsageResolvers<ContextType>;
  WorkspaceInvitation?: WorkspaceInvitationResolvers<ContextType>;
  WorkspaceInvitationConnection?: WorkspaceInvitationConnectionResolvers<ContextType>;
  WorkspaceInvitationEdge?: WorkspaceInvitationEdgeResolvers<ContextType>;
  WorkspaceInvitationEventGrant?: WorkspaceInvitationEventGrantResolvers<ContextType>;
  WorkspaceInvitationPreview?: WorkspaceInvitationPreviewResolvers<ContextType>;
  WorkspaceMember?: WorkspaceMemberResolvers<ContextType>;
  WorkspaceMemberConnection?: WorkspaceMemberConnectionResolvers<ContextType>;
  WorkspaceMemberEdge?: WorkspaceMemberEdgeResolvers<ContextType>;
  WorkspaceMembership?: WorkspaceMembershipResolvers<ContextType>;
};

