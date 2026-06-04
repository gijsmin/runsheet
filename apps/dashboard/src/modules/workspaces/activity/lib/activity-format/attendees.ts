import {
  changedFieldsLabel,
  readChangedMarkers,
  readString,
} from "@/modules/workspaces/activity/lib/activity-format/metadata";
import type {
  ActivityFormatParts,
  ActivityFormatterResult,
} from "@/modules/workspaces/activity/lib/activity-format/types";

export const formatAttendeeActivity = ({
  row,
  metadata,
  details,
  baseSubject,
}: ActivityFormatParts): ActivityFormatterResult => {
  switch (row.type) {
    case "attendee.created":
      return { title: { prefix: "added attendee", subject: baseSubject } };
    case "attendee.updated": {
      const changed = readChangedMarkers(metadata);
      if (changed.length > 0) {
        details.push({ kind: "text", label: changedFieldsLabel(changed) });
      }
      return { title: { prefix: "updated attendee", subject: baseSubject } };
    }
    case "attendee.approved":
      return {
        title: { prefix: "approved attendee", subject: baseSubject },
        tone: "green",
      };
    case "attendee.declined":
      return {
        title: { prefix: "declined attendee", subject: baseSubject },
        tone: "red",
      };
    case "attendee.moved_guestlist": {
      const from = readString(metadata.from_display_id);
      const to = readString(metadata.to_display_id);
      if (from && to) details.push({ kind: "transition", from, to });
      return { title: { prefix: "moved attendee", subject: baseSubject } };
    }
    case "attendee.deleted":
      return {
        title: { prefix: "deleted attendee", subject: baseSubject },
        tone: "red",
      };
    case "attendee.restored":
      return {
        title: { prefix: "restored attendee", subject: baseSubject },
        tone: "green",
      };
    case "attendee.note_added":
      return { title: { prefix: "added a note", subject: baseSubject } };
    case "attendee.note_updated":
      return { title: { prefix: "edited a note", subject: baseSubject } };
    case "attendee.related_added":
      return {
        title: {
          prefix: "linked",
          subject: baseSubject,
          suffix: " to another attendee",
        },
        tone: "green",
      };
    case "attendee.related_removed":
      return {
        title: {
          prefix: "unlinked",
          subject: baseSubject,
          suffix: " from another attendee",
        },
        tone: "red",
      };
    case "attendee.custom_field_value_updated":
      return {
        title: {
          prefix: "updated a custom field for",
          subject: baseSubject,
        },
      };
    case "assigned_item.created": {
      // Review-first assign creates `pending` rows ("added"); an approve-intent
      // assign creates `approved` rows ("assigned"). Quantity is always shown.
      const assigned = readString(metadata.status) === "approved";
      return {
        title: {
          prefix: assigned ? "assigned" : "added",
          subject: assignedItemLabel(metadata, { alwaysShowQuantity: true }),
        },
        tone: "green",
      };
    }
    case "assigned_item.removed":
      return {
        title: {
          prefix: "removed",
          subject: assignedItemLabel(metadata, { alwaysShowQuantity: false }),
        },
        tone: "red",
      };
    case "assigned_item.approved":
      return {
        title: {
          prefix: "approved",
          subject: assignedItemLabel(metadata, { alwaysShowQuantity: false }),
        },
        tone: "green",
      };
    case "assigned_item.declined":
      return {
        title: {
          prefix: "declined",
          subject: assignedItemLabel(metadata, { alwaysShowQuantity: false }),
        },
        tone: "red",
      };
    case "assigned_item.revoked":
      return {
        title: {
          prefix: "revoked",
          subject: assignedItemLabel(metadata, { alwaysShowQuantity: false }),
        },
        tone: "red",
      };
    case "assigned_item.restored":
      return {
        title: {
          prefix: "restored",
          subject: assignedItemLabel(metadata, { alwaysShowQuantity: false }),
          suffix: " to pending review",
        },
        tone: "green",
      };
    default:
      return null;
  }
};

/** Quantity from the (frontend-grouped) metadata; defaults to 1. */
const readAssignedItemQuantity = (
  metadata: Record<string, unknown>,
): number => {
  const quantity = metadata.quantity;
  return typeof quantity === "number" && quantity > 0 ? quantity : 1;
};

/**
 * Human-readable assigned-item subject from the metadata snapshot, e.g.
 * `2× Weekend Ticket · Weekend`. `alwaysShowQuantity` forces the `N×` prefix for
 * create/remove rows; status rows show it only when grouped (quantity > 1). Old
 * rows without an `item_name` snapshot fall back to a generic label.
 */
const assignedItemLabel = (
  metadata: Record<string, unknown>,
  { alwaysShowQuantity }: { alwaysShowQuantity: boolean },
): string => {
  const name = readString(metadata.item_name) ?? "an item";
  const dateLabel = readString(metadata.event_date_label);
  const quantity = readAssignedItemQuantity(metadata);
  const quantityPrefix =
    alwaysShowQuantity || quantity > 1 ? `${quantity}× ` : "";
  const datePart = dateLabel ? ` · ${dateLabel}` : "";
  return `${quantityPrefix}${name}${datePart}`;
};
