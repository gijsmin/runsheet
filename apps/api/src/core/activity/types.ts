import type { ActivityActorType } from "@runsheet/database";

/** Plain JSON-shaped object used for activity metadata payloads. */
type ActivityMetadata = Record<string, unknown>;

/** Canonical activity type strings accepted by the activity recorder. */
export const activityTypeValues = [
  "workspace.created",
  "workspace.updated",
  "workspace.deactivated",
  "workspace.restored",
  "workspace.member_invited",
  "workspace.invitation_revoked",
  "workspace.member_joined",
  "workspace.member_role_changed",
  "workspace.member_removed",
  "workspace.member_left",
  "workspace.ownership_transferred",
  "role.created",
  "role.updated",
  "role.deleted",
  "role.restored",
  "role.permissions_changed",
  "event.created",
  "event.updated",
  "event.activated",
  "event.archived",
  "event.restored",
  "event.deleted",
  "event.date_created",
  "event.date_updated",
  "event.date_removed",
  "event.membership_granted",
  "event.membership_revoked",
  "guestlist.created",
  "guestlist.updated",
  "guestlist.archived",
  "guestlist.restored",
  "guestlist.reordered",
  "custom_field.created",
  "custom_field.updated",
  "custom_field.archived",
  "custom_field.restored",
  "custom_field.reordered",
  "item.created",
  "item.updated",
  "item.archived",
  "item.restored",
  "item.reordered",
  "attendee.created",
  "attendee.updated",
  "attendee.approved",
  "attendee.declined",
  "attendee.moved_guestlist",
  "attendee.dates_updated",
  "attendee.deleted",
  "attendee.restored",
  "attendee.remark_added",
  "attendee.remark_updated",
  "attendee.related_added",
  "attendee.related_removed",
  "attendee.custom_field_value_updated",
  "assigned_item.created",
  "assigned_item.removed",
  "assigned_item.approved",
  "assigned_item.declined",
  "assigned_item.revoked",
  "assigned_item.restored",
  "assigned_item.issued",
  "assigned_item.issue_undone",
  "checkin.performed",
  "checkin.undone",
  "partner.created",
  "partner.updated",
  "partner.archived",
  "partner.restored",
  "partner_contact.created",
  "partner_contact.updated",
  "partner_contact.archived",
  "template.created",
  "template.updated",
  "template.archived",
  "template.restored",
  "template.media_added",
  "template.media_removed",
  "template.assignment_set",
  "template.assignment_cleared",
  "file.uploaded",
  "file.linked",
  "file.replaced",
  "file.unlinked",
  "file.deleted",
  "event.image_added",
  "event.image_changed",
  "event.image_removed",
  "billing.subscription_started",
  "billing.subscription_canceled",
  "billing.subscription_reactivated",
  "billing.plan_changed",
] as const;

export type ActivityType = (typeof activityTypeValues)[number];

/** Input accepted by the canonical activity recorder. */
export type RecordActivityInput = {
  workspaceId: string;
  eventId?: string | null;
  actorType: ActivityActorType;
  actorUserId?: string | null;
  actorLabel?: string | null;
  type: ActivityType;
  summary?: string;
  targetType: string;
  targetId: string;
  metadata?: ActivityMetadata;
};
