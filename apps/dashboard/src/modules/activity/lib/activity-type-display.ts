import { ACTIVITY_TYPE_FILTERS } from "@/modules/activity/lib/activity-filter-options";
import type { ActivityTypeIcon } from "@/modules/activity/lib/activity-model";

const TYPE_FILTER_LABELS = new Map(
  ACTIVITY_TYPE_FILTERS.map((option) => [option.id, option.label]),
);

/** Maps an activity-log type string to a short human-readable label. */
export const activityTypeLabel = (type: string): string => {
  const filterLabel = TYPE_FILTER_LABELS.get(type);
  if (filterLabel) return filterLabel;
  switch (type) {
    case "workspace.created":
      return "Created workspace";
    case "workspace.updated":
      return "Updated workspace";
    case "workspace.member_invited":
      return "Invited a member";
    case "workspace.invitation_revoked":
      return "Revoked an invitation";
    case "workspace.member_joined":
      return "Joined the workspace";
    case "workspace.member_role_changed":
      return "Changed a workspace role";
    case "workspace.member_removed":
      return "Removed a member";
    case "workspace.member_left":
      return "Left the workspace";
    case "workspace.ownership_transferred":
      return "Transferred workspace ownership";
    case "role.created":
      return "Created a role";
    case "role.updated":
      return "Updated a role";
    case "role.permissions_changed":
      return "Changed role permissions";
    case "role.deleted":
      return "Deleted a role";
    case "role.restored":
      return "Restored a role";
    case "event.created":
      return "Created an event";
    case "event.updated":
      return "Updated an event";
    case "event.archived":
      return "Archived an event";
    case "event.restored":
      return "Restored an event";
    case "event.activated":
      return "Activated an event";
    case "event.deleted":
      return "Deleted an event";
    case "event.date_created":
      return "Created an event date";
    case "event.date_updated":
      return "Updated an event date";
    case "event.date_removed":
      return "Removed an event date";
    case "event.membership_granted":
      return "Granted event access";
    case "event.membership_revoked":
      return "Revoked event access";
    case "guestlist.created":
      return "Created a guestlist";
    case "guestlist.archived":
      return "Archived a guestlist";
    case "guestlist.reordered":
      return "Reordered guestlists";
    case "file.uploaded":
      return "Uploaded a file";
    case "file.linked":
      return "Linked a file";
    case "file.replaced":
      return "Replaced a file";
    case "file.unlinked":
      return "Unlinked a file";
    case "file.deleted":
      return "Deleted a file";
    case "event.image_added":
      return "Added an event image";
    case "event.image_changed":
      return "Changed an event image";
    case "event.image_removed":
      return "Removed an event image";
    case "attendee.created":
      return "Added an attendee";
    case "attendee.updated":
      return "Updated an attendee";
    case "attendee.approved":
      return "Approved an attendee";
    case "attendee.declined":
      return "Declined an attendee";
    case "attendee.moved_guestlist":
      return "Moved an attendee";
    case "attendee.deleted":
      return "Deleted an attendee";
    case "attendee.restored":
      return "Restored an attendee";
    case "attendee.remark_added":
      return "Added a remark";
    case "attendee.remark_updated":
      return "Updated a remark";
    case "attendee.related_added":
      return "Linked a related attendee";
    case "attendee.related_removed":
      return "Unlinked a related attendee";
    case "attendee.custom_field_value_updated":
      return "Updated a custom field";
    case "attendee.dates_updated":
      return "Updated attending dates";
    case "assigned_item.created":
      return "Assigned an item";
    case "assigned_item.removed":
      return "Removed an assigned item";
    case "assigned_item.approved":
      return "Approved an assigned item";
    case "assigned_item.declined":
      return "Declined an assigned item";
    case "assigned_item.revoked":
      return "Revoked an assigned item";
    case "assigned_item.restored":
      return "Restored an assigned item";
    case "assigned_item.issued":
      return "Issued an item";
    case "assigned_item.issue_undone":
      return "Marked an item not issued";
    case "checkin.performed":
      return "Checked in an attendee";
    case "checkin.undone":
      return "Undid a check-in";
    case "partner.created":
      return "Created a partner";
    case "partner.updated":
      return "Updated a partner";
    case "partner.archived":
      return "Archived a partner";
    case "partner.restored":
      return "Restored a partner";
    case "partner_contact.created":
      return "Added a partner contact";
    case "partner_contact.updated":
      return "Updated a partner contact";
    case "partner_contact.archived":
      return "Archived a partner contact";
    default:
      return "Recorded activity";
  }
};

/** Maps an activity-log type to the icon name rendered in the timeline. */
export const activityTypeIcon = (type: string): ActivityTypeIcon => {
  switch (type) {
    case "workspace.member_invited":
      return "user-plus";
    case "workspace.invitation_revoked":
      return "mail-x";
    case "workspace.member_joined":
      return "user-check";
    case "workspace.member_role_changed":
    case "role.created":
    case "role.updated":
    case "role.permissions_changed":
    case "role.deleted":
    case "role.restored":
      return "shield";
    case "workspace.member_removed":
    case "workspace.member_left":
      return "user-minus";
    case "workspace.ownership_transferred":
      return "shield";
    case "event.membership_granted":
      return "key";
    case "event.membership_revoked":
      return "shield-off";
    case "file.uploaded":
    case "file.linked":
    case "file.replaced":
    case "file.unlinked":
    case "file.deleted":
      return "file";
    case "event.created":
    case "event.updated":
    case "event.archived":
    case "event.restored":
    case "event.deleted":
    case "event.date_created":
    case "event.date_updated":
    case "event.date_removed":
      return "calendar";
    case "attendee.created":
      return "user-plus";
    case "attendee.approved":
      return "user-check";
    case "attendee.declined":
    case "attendee.deleted":
      return "user-x";
    case "attendee.restored":
      return "rotate";
    case "attendee.updated":
    case "attendee.custom_field_value_updated":
    case "attendee.remark_added":
    case "attendee.remark_updated":
      return "pencil";
    case "attendee.moved_guestlist":
      return "user-minus";
    case "attendee.related_added":
      return "link";
    case "attendee.related_removed":
      return "unlink";
    case "assigned_item.created":
      return "tag";
    case "assigned_item.removed":
      // Unassigning is a reversible soft-delete (Archive over Delete), so it
      // reads as a disassociation, never the destructive trash can.
      return "unlink";
    case "assigned_item.approved":
      return "check";
    case "assigned_item.declined":
      return "x";
    case "assigned_item.revoked":
      return "shield-off";
    case "assigned_item.restored":
    case "assigned_item.issue_undone":
      return "rotate";
    case "assigned_item.issued":
      return "check";
    case "checkin.performed":
      return "user-check";
    case "checkin.undone":
      return "rotate";
    case "partner.created":
    case "partner_contact.created":
      return "user-plus";
    case "partner.updated":
    case "partner_contact.updated":
      return "pencil";
    case "partner.archived":
      return "trash";
    case "partner.restored":
      return "rotate";
    case "partner_contact.archived":
      return "user-minus";
    default:
      return "activity";
  }
};
