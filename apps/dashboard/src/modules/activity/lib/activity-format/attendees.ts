import {
  changedFieldsLabel,
  fieldTransitionDetails,
  isRecord,
  readChangedMarkers,
  readDisplayFieldChanges,
  readString,
} from "@/modules/activity/lib/activity-format/metadata";
import type {
  ActivityFormatParts,
  ActivityFormatterResult,
} from "@/modules/activity/lib/activity-format/types";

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
      // New rows carry name/email before→after values; render them as
      // transitions. Legacy rows only marked which field changed.
      const changes = readDisplayFieldChanges(metadata);
      if (changes.length > 0) {
        for (const item of fieldTransitionDetails(changes)) details.push(item);
      } else {
        const changed = readChangedMarkers(metadata);
        if (changed.length > 0) {
          details.push({ kind: "text", label: changedFieldsLabel(changed) });
        }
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
    // A remark belongs to the attendee in this pane; the body never enters
    // activity metadata (privacy), and `baseSubject` falls back to the event
    // name — which read misleadingly as "added a remark <Event>". So the action
    // stands alone; the attendee chip (workspace feed) carries the context.
    case "attendee.remark_added":
      return { title: { prefix: "added a remark" } };
    case "attendee.remark_updated":
      return { title: { prefix: "edited a remark" } };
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
    case "attendee.custom_field_value_updated": {
      const audit = isRecord(metadata.audit) ? metadata.audit : null;
      if (!audit) {
        // Legacy rows (pre-audit metadata shape): which field is unknown.
        return { title: { prefix: "updated a custom field" } };
      }
      const fieldLabel = readString(audit.field_label) ?? "a custom field";
      const changeKind = readString(audit.change_kind);
      const from = readString(audit.old_display_value);
      const to = readString(audit.new_display_value);
      if (changeKind === "changed" && from && to) {
        details.push({ kind: "transition", from, to });
      } else if (changeKind === "added" && to) {
        details.push({ kind: "text", label: `set to ${to}` });
      } else if (changeKind === "cleared" || changeKind === "removed") {
        // Default tone (not muted): "cleared" is a meaningful state, and the
        // muted token fails AA contrast for this short label.
        details.push({ kind: "text", label: "cleared" });
      }
      // The field label is the bold subject; the event chip (rendered from the
      // row's event) already provides event context, and the attendee is the
      // surrounding pane — so no "for <event>" suffix (it read as duplicate and,
      // since the row has no attendee name, misleadingly named the event).
      return { title: { prefix: "updated", subject: fieldLabel } };
    }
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
        // Unassigning is a reversible soft-delete, not a destructive action —
        // a neutral tone keeps it from reading like a deletion in the feed.
        tone: "gray",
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
    case "assigned_item.issued":
      return {
        title: {
          prefix: "issued",
          subject: assignedItemLabel(metadata, { alwaysShowQuantity: false }),
        },
        tone: "green",
      };
    case "assigned_item.issue_undone":
      // Undo-issue is a reversible, logged correction (it never deletes the row
      // or touches the check-in), so it reads neutral, not destructive.
      return {
        title: {
          prefix: "marked",
          subject: assignedItemLabel(metadata, { alwaysShowQuantity: false }),
          suffix: " as not issued",
        },
        tone: "gray",
      };
    // Check-in is an attendee-lifecycle action (like approve/decline): the
    // attendee is the subject. Issuing and check-in are independent, so undo
    // never implies anything about issued items.
    case "checkin.performed":
      return {
        title: { prefix: "checked in", subject: baseSubject },
        tone: "green",
      };
    case "checkin.undone":
      return {
        title: { prefix: "undid check-in for", subject: baseSubject },
        tone: "gray",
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
