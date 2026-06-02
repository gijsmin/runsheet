import {
  dateWindowDetail,
  fieldTransitionDetails,
  fileSizeDetail,
  permissionCountDetail,
  readChangedFields,
  readString,
  readStringArray,
} from "@/modules/workspaces/activity/lib/activity-format/metadata";
import type {
  ActivityFormatParts,
  ActivityFormatterResult,
} from "@/modules/workspaces/activity/lib/activity-format/types";

export const formatRoleFileEventActivity = ({
  row,
  metadata,
  details,
  roleName,
  memberName,
  baseSubject,
}: ActivityFormatParts): ActivityFormatterResult => {
  switch (row.type) {
    case "event.membership_granted": {
      const targetName = memberName(
        readString(metadata.workspace_membership_id),
      );
      const grantedRole = roleName(readString(metadata.role_id));
      if (grantedRole) details.push({ kind: "text", label: grantedRole });
      return {
        title: {
          prefix: targetName
            ? "granted event access to"
            : "granted event access",
          subject: targetName,
        },
      };
    }
    case "event.membership_revoked":
      return { title: { prefix: "revoked event access" } };
    case "role.created":
      details.push(permissionCountDetail(metadata.initial_permission_count));
      return { title: { prefix: "created role", subject: baseSubject } };
    case "role.updated":
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      return { title: { prefix: "updated role", subject: baseSubject } };
    case "role.permissions_changed":
      for (const permission of readStringArray(metadata.added)) {
        details.push({ kind: "permission", label: permission, tone: "added" });
      }
      for (const permission of readStringArray(metadata.removed)) {
        details.push({
          kind: "permission",
          label: permission,
          tone: "removed",
        });
      }
      return {
        title: { prefix: "updated permissions for", subject: baseSubject },
      };
    case "role.deleted":
      return {
        title: { prefix: "deleted role", subject: baseSubject },
        tone: "red",
      };
    case "role.restored":
      return {
        title: { prefix: "restored role", subject: baseSubject },
        tone: "green",
      };
    case "file.uploaded":
      details.push(fileSizeDetail(metadata.size_bytes));
      return {
        title: {
          prefix: "uploaded",
          subject: baseSubject,
          suffix: row.event ? undefined : " to the workspace",
        },
      };
    case "file.linked": {
      const targetType = readString(metadata.target_type);
      return {
        title: {
          prefix: "linked",
          subject: baseSubject,
          suffix: targetType === "workspace" ? " to the workspace" : undefined,
        },
      };
    }
    case "file.replaced": {
      const targetType = readString(metadata.target_type);
      return {
        title: {
          prefix: "replaced",
          subject: baseSubject,
          suffix: targetType === "workspace" ? " on the workspace" : undefined,
        },
      };
    }
    case "file.unlinked":
      return { title: { prefix: "unlinked a file" } };
    case "file.deleted":
      return {
        title: { prefix: "deleted", subject: baseSubject },
        tone: "red",
      };
    case "event.created":
      return { title: { prefix: "created event", subject: baseSubject } };
    case "event.updated":
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      return { title: { prefix: "updated event", subject: baseSubject } };
    case "event.archived":
      return {
        title: { prefix: "archived event", subject: baseSubject },
        tone: "gray",
      };
    case "event.restored":
      return {
        title: { prefix: "restored event", subject: baseSubject },
        tone: "green",
      };
    case "event.deleted":
      return {
        title: { prefix: "deleted event", subject: baseSubject },
        tone: "red",
      };
    case "event.date_created":
      details.push(dateWindowDetail(metadata.starts_at, metadata.ends_at));
      return {
        title: { prefix: "created event date", subject: baseSubject },
      };
    case "event.date_updated":
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      return { title: { prefix: "updated an event date" } };
    case "event.date_removed":
      return { title: { prefix: "removed an event date" }, tone: "red" };
    case "event.image_added":
      return { title: { prefix: "added an event image" } };
    case "event.image_changed":
      return { title: { prefix: "changed an event image" } };
    case "event.image_removed":
      return { title: { prefix: "removed an event image" }, tone: "red" };
    default:
      return null;
  }
};
