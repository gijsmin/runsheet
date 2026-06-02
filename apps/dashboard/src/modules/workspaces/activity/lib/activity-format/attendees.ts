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
    case "assigned_item.created":
      return {
        title: { prefix: "assigned an item to", subject: baseSubject },
        tone: "green",
      };
    case "assigned_item.removed":
      return {
        title: {
          prefix: "removed an assigned item from",
          subject: baseSubject,
        },
        tone: "red",
      };
    default:
      return null;
  }
};
