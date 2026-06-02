import {
  fieldTransitionDetails,
  humanizeField,
  readChange,
  readChangedFields,
  readString,
  shortId,
} from "@/modules/workspaces/activity/lib/activity-format/metadata";
import type {
  ActivityFormatParts,
  ActivityFormatterResult,
} from "@/modules/workspaces/activity/lib/activity-format/types";

export const formatWorkspaceActivity = ({
  row,
  metadata,
  details,
  roleName,
  memberName,
  invitation,
  actorLabel,
  baseSubject,
}: ActivityFormatParts): ActivityFormatterResult => {
  switch (row.type) {
    case "workspace.created":
      return { title: { prefix: "created workspace", subject: baseSubject } };
    case "workspace.updated": {
      const fieldChanges = readChangedFields(metadata);
      const first = fieldChanges[0];
      if (fieldChanges.length === 1 && first) {
        details.push({
          kind: "transition",
          from: first.change.from,
          to: first.change.to,
        });
        return {
          title: {
            prefix: "changed workspace",
            subject: humanizeField(first.field),
          },
        };
      }
      details.push(...fieldTransitionDetails(fieldChanges));
      return { title: { prefix: "updated workspace", subject: baseSubject } };
    }
    case "workspace.member_invited": {
      const email = readString(metadata.email) ?? invitation?.email ?? null;
      const invitedRole =
        roleName(readString(metadata.role_id)) ??
        invitation?.role?.name ??
        null;
      details.push({
        kind: "text",
        label: "Email sent · pending acceptance",
        tone: "muted",
      });
      return {
        title: email
          ? {
              prefix: "invited",
              subject: email,
              suffix: invitedRole ? ` as ${invitedRole}` : undefined,
            }
          : { prefix: baseSubject ?? "invited a member" },
      };
    }
    case "workspace.invitation_revoked": {
      const reason = readString(metadata.reason);
      if (reason === "superseded_by_resend") {
        details.push({
          kind: "text",
          label: "Replaced by a new invitation",
          tone: "muted",
        });
      }
      return {
        title: invitation?.email
          ? { prefix: "revoked invitation for", subject: invitation.email }
          : { prefix: "revoked an invitation" },
      };
    }
    case "workspace.member_joined": {
      const targetName = memberName(row.targetId) ?? actorLabel;
      const joinedRole = roleName(readString(metadata.role_id));
      if (joinedRole) details.push({ kind: "text", label: joinedRole });
      return {
        title: {
          prefix: targetName ? "" : "joined the workspace",
          subject: targetName,
          suffix: targetName ? " joined the workspace" : undefined,
        },
      };
    }
    case "workspace.member_role_changed": {
      const targetName = memberName(row.targetId) ?? "a member";
      const roleChange = readChange(metadata.role_id);
      if (roleChange) {
        details.push({
          kind: "transition",
          from: roleName(roleChange.from) ?? shortId(roleChange.from),
          to: roleName(roleChange.to) ?? shortId(roleChange.to),
        });
      }
      return {
        title: {
          prefix: "changed",
          subject: `${targetName}'s`,
          suffix: " role",
        },
      };
    }
    case "workspace.member_removed": {
      const targetName = memberName(row.targetId);
      return {
        title: targetName
          ? {
              prefix: "removed",
              subject: targetName,
              suffix: " from the workspace",
            }
          : { prefix: "removed a member from the workspace" },
      };
    }
    case "workspace.member_left": {
      const targetName = memberName(row.targetId) ?? actorLabel;
      return {
        title: targetName
          ? {
              prefix: "",
              subject: targetName,
              suffix: " left the workspace",
            }
          : { prefix: "left the workspace" },
      };
    }
    case "workspace.ownership_transferred": {
      const newOwnerName = memberName(readString(metadata.to_membership_id));
      const demotedRole = roleName(readString(metadata.demoted_to_role_id));
      return {
        title: newOwnerName
          ? {
              prefix: "transferred ownership to",
              subject: newOwnerName,
              suffix: demotedRole ? ` and became ${demotedRole}` : undefined,
            }
          : { prefix: baseSubject ?? "transferred workspace ownership" },
      };
    }
    default:
      return null;
  }
};
