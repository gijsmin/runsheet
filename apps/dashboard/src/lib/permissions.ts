const WORKSPACE_MEMBERS_VIEW = "workspace.members.view";
const WORKSPACE_MEMBERS_INVITE = "workspace.members.invite";
const WORKSPACE_MEMBERS_UPDATE = "workspace.members.update";
const WORKSPACE_MEMBERS_REMOVE = "workspace.members.remove";
const WORKSPACE_ROLES_VIEW = "workspace.roles.view";
const WORKSPACE_ROLES_CREATE = "workspace.roles.create";
const WORKSPACE_ROLES_UPDATE = "workspace.roles.update";
const WORKSPACE_ROLES_DELETE = "workspace.roles.delete";
const WORKSPACE_ROLES_RESTORE = "workspace.roles.restore";
const WORKSPACE_ROLES_PERMISSIONS_UPDATE = "workspace.roles.permissions.update";
const EVENT_VIEW = "event.view";
const EVENT_MEMBERS_MANAGE = "event.members.manage";
const EVENT_SETTINGS_MANAGE = "event.settings.manage";
const EVENT_UPDATE = "event.update";
const EVENT_ARCHIVE = "event.archive";
const EVENT_RESTORE = "event.restore";
const EVENT_DELETE = "event.delete";
const EVENT_TEMPLATES_MANAGE = "event.templates.manage";
const EVENT_ACTIVITY_VIEW = "event.activity.view";
const GUESTLIST_VIEW = "guestlist.view";
const GUESTLIST_CREATE = "guestlist.create";
const GUESTLIST_UPDATE = "guestlist.update";
const GUESTLIST_ARCHIVE = "guestlist.archive";
const GUESTLIST_RESTORE = "guestlist.restore";
const GUESTLIST_REORDER = "guestlist.reorder";
const GUESTLIST_CUSTOM_FIELDS_VIEW = "guestlist.custom_fields.view";
const GUESTLIST_CUSTOM_FIELDS_MANAGE = "guestlist.custom_fields.manage";
const ITEM_VIEW = "item.view";
const ITEM_CREATE = "item.create";
const ITEM_UPDATE = "item.update";
const ITEM_ARCHIVE = "item.archive";
const ITEM_RESTORE = "item.restore";
const ITEM_REORDER = "item.reorder";
const ATTENDEE_VIEW = "attendee.view";
const ATTENDEE_CREATE = "attendee.create";
const ATTENDEE_UPDATE = "attendee.update";
const ATTENDEE_DELETE = "attendee.delete";
const ATTENDEE_RESTORE = "attendee.restore";
const ATTENDEE_APPROVE = "attendee.approve";
const ATTENDEE_DECLINE = "attendee.decline";
const ATTENDEE_CHANGE_GUESTLIST = "attendee.change_guestlist";
const ATTENDEE_REMARKS_VIEW = "attendee.remarks.view";
const ATTENDEE_REMARKS_MANAGE = "attendee.remarks.manage";
const ATTENDEE_RELATED_VIEW = "attendee.related.view";
const ATTENDEE_RELATED_MANAGE = "attendee.related.manage";
const ATTENDEE_ACTIVITY_VIEW = "attendee.activity.view";
const ITEM_ASSIGN = "item.assign";
const ITEM_APPROVE = "item.approve";
const ITEM_ISSUE = "item.issue";
const CHECKIN_VIEW = "checkin.view";
const CHECKIN_PERFORM = "checkin.perform";
const CHECKIN_UNDO = "checkin.undo";
const ACTIVITY_VIEW = "activity.view";
const WORKSPACE_BILLING_VIEW = "workspace.billing.view";
const WORKSPACE_BILLING_MANAGE = "workspace.billing.manage";
const WORKSPACE_BILLING_CHANGE_PLAN = "workspace.billing.change_plan";
const WORKSPACE_BILLING_OPEN_PORTAL = "workspace.billing.open_portal";
const WORKSPACE_BILLING_VIEW_INVOICES = "workspace.billing.view_invoices";
const PARTNER_VIEW = "partner.view";
const PARTNER_CREATE = "partner.create";
const PARTNER_UPDATE = "partner.update";
const PARTNER_ARCHIVE = "partner.archive";
const PARTNER_RESTORE = "partner.restore";
const PARTNER_CONTACTS_VIEW = "partner.contacts.view";
const PARTNER_CONTACTS_CREATE = "partner.contacts.create";
const PARTNER_CONTACTS_UPDATE = "partner.contacts.update";
const PARTNER_CONTACTS_ARCHIVE = "partner.contacts.archive";
const PARTNER_CONTACTS_RESTORE = "partner.contacts.restore";
const PARTNER_ACTIVITY_VIEW = "partner.activity.view";
const WORKSPACE_SETTINGS_PERMISSIONS = new Set([
  "workspace.view",
  "workspace.manage_settings",
  "workspace.update",
]);

/** Returns whether workspace member navigation should be visible. */
export const canViewWorkspaceMembers = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_MEMBERS_VIEW);

export const canInviteWorkspaceMembers = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_MEMBERS_INVITE);

export const canUpdateWorkspaceMembers = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_MEMBERS_UPDATE);

export const canRemoveWorkspaceMembers = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_MEMBERS_REMOVE);

export const canManageEventMembers = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(EVENT_MEMBERS_MANAGE);

/** Reads require event.view; template reads ride on it. */
export const canViewTemplates = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(EVENT_VIEW);

/** Create/update/archive/restore templates + template media uploads. */
export const canManageTemplates = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(EVENT_TEMPLATES_MANAGE);

/** Returns whether the event Settings nav entry should be visible. */
export const canManageEventSettings = (
  permissionKeys: readonly string[],
): boolean =>
  permissionKeys.includes(EVENT_VIEW) ||
  permissionKeys.includes(EVENT_SETTINGS_MANAGE) ||
  permissionKeys.includes(EVENT_MEMBERS_MANAGE);

/**
 * Returns whether the event General settings edit affordances should be enabled.
 * The backend authorizes identity/image/date edits with `event.update`; the
 * Settings surface additionally requires `event.settings.manage`, so editing is
 * offered only when the viewer holds both keys (the backend stays authoritative).
 */
export const canEditEventSettings = (
  permissionKeys: readonly string[],
): boolean =>
  permissionKeys.includes(EVENT_SETTINGS_MANAGE) &&
  permissionKeys.includes(EVENT_UPDATE);

export const canArchiveEvent = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(EVENT_ARCHIVE);

export const canRestoreEvent = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(EVENT_RESTORE);

export const canDeleteEvent = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(EVENT_DELETE);

/** Returns whether the event Activity nav entry should be visible. */
export const canViewEventActivity = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(EVENT_ACTIVITY_VIEW);

export const canViewGuestlists = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(GUESTLIST_VIEW);

export const canCreateGuestlists = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(GUESTLIST_CREATE);

export const canUpdateGuestlists = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(GUESTLIST_UPDATE);

export const canArchiveGuestlists = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(GUESTLIST_ARCHIVE);

export const canRestoreGuestlists = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(GUESTLIST_RESTORE);

export const canReorderGuestlists = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(GUESTLIST_REORDER);

export const canViewGuestlistCustomFields = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(GUESTLIST_CUSTOM_FIELDS_VIEW);

export const canManageGuestlistCustomFields = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(GUESTLIST_CUSTOM_FIELDS_MANAGE);

export const canViewItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_VIEW);

export const canCreateItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_CREATE);

export const canUpdateItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_UPDATE);

export const canArchiveItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_ARCHIVE);

export const canRestoreItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_RESTORE);

export const canReorderItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_REORDER);

/**
 * Attendee affordance helpers. Each mirrors the backend event-scoped permission
 * key the corresponding resolver enforces (spec 0029 §Permissions). The backend
 * stays authoritative — hiding or disabling a control is never authorization.
 */
export const canViewAttendees = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ATTENDEE_VIEW);

export const canCreateAttendee = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ATTENDEE_CREATE);

export const canUpdateAttendee = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ATTENDEE_UPDATE);

export const canDeleteAttendee = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ATTENDEE_DELETE);

export const canRestoreAttendee = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(ATTENDEE_RESTORE);

export const canApproveAttendee = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(ATTENDEE_APPROVE);

export const canDeclineAttendee = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(ATTENDEE_DECLINE);

export const canChangeAttendeeGuestlist = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(ATTENDEE_CHANGE_GUESTLIST);

export const canViewAttendeeRemarks = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(ATTENDEE_REMARKS_VIEW);

export const canManageAttendeeRemarks = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(ATTENDEE_REMARKS_MANAGE);

export const canViewRelated = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ATTENDEE_RELATED_VIEW);

export const canManageRelated = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ATTENDEE_RELATED_MANAGE);

export const canViewAttendeeActivity = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(ATTENDEE_ACTIVITY_VIEW);

export const canAssignItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_ASSIGN);

export const canApproveItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_APPROVE);

/** `item.issue` — gates issuing AND undo-issuing assigned items (0035). */
export const canIssueItems = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(ITEM_ISSUE);

/**
 * Gates the read-only check-in display (spec 0035 §UI Notes). The backend also
 * gates `Attendee.activeCheckIn` / the `CHECKED_IN` lifecycle stage on this key,
 * so this only controls whether the dashboard surfaces the check-in detail.
 */
export const canViewCheckIn = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(CHECKIN_VIEW);

/** `checkin.perform` — gates performing a check-in (0035). */
export const canPerformCheckIn = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(CHECKIN_PERFORM);

/** `checkin.undo` — gates undoing an active check-in (0035). */
export const canUndoCheckIn = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(CHECKIN_UNDO);

export const canViewWorkspaceRoles = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_ROLES_VIEW);

export const canCreateWorkspaceRoles = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_ROLES_CREATE);

export const canUpdateWorkspaceRoles = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_ROLES_UPDATE);

export const canUpdateWorkspaceRolePermissions = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_ROLES_PERMISSIONS_UPDATE);

export const canDeleteWorkspaceRoles = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_ROLES_DELETE);

export const canRestoreWorkspaceRoles = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_ROLES_RESTORE);

export const canViewWorkspaceActivity = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(ACTIVITY_VIEW);

/** Returns whether workspace settings navigation should be visible. */
export const canViewWorkspaceSettings = (
  permissionKeys: readonly string[],
): boolean =>
  permissionKeys.some((key) => WORKSPACE_SETTINGS_PERMISSIONS.has(key));

export const canViewBilling = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(WORKSPACE_BILLING_VIEW);

export const canManageBilling = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(WORKSPACE_BILLING_MANAGE);

export const canChangePlan = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(WORKSPACE_BILLING_CHANGE_PLAN);

export const canOpenBillingPortal = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(WORKSPACE_BILLING_OPEN_PORTAL);

export const canViewInvoices = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(WORKSPACE_BILLING_VIEW_INVOICES);

/**
 * Partner affordance helpers. Each mirrors the backend workspace-scoped
 * permission key the corresponding resolver enforces (spec 0030 §Permission
 * catalog). The backend stays authoritative — hiding or disabling a control is
 * never authorization.
 */
export const canViewPartners = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(PARTNER_VIEW);

export const canCreatePartners = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(PARTNER_CREATE);

export const canUpdatePartners = (permissionKeys: readonly string[]): boolean =>
  permissionKeys.includes(PARTNER_UPDATE);

export const canArchivePartners = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(PARTNER_ARCHIVE);

export const canRestorePartners = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(PARTNER_RESTORE);

export const canViewPartnerContacts = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(PARTNER_CONTACTS_VIEW);

export const canCreatePartnerContacts = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(PARTNER_CONTACTS_CREATE);

export const canUpdatePartnerContacts = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(PARTNER_CONTACTS_UPDATE);

export const canArchivePartnerContacts = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(PARTNER_CONTACTS_ARCHIVE);

export const canRestorePartnerContacts = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(PARTNER_CONTACTS_RESTORE);

export const canViewPartnerActivity = (
  permissionKeys: readonly string[],
): boolean => permissionKeys.includes(PARTNER_ACTIVITY_VIEW);
