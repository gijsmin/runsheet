import type {
  ActivityDetailItem,
  ActivityFormatContext,
  ActivityRowForDisplay,
  FormattedActivityRow,
} from "@/modules/workspaces/activity/lib/activity-model";
import {
  activityTypeIcon,
  activityTypeLabel,
} from "@/modules/workspaces/activity/lib/activity-type-display";

/** Builds the headline, details, and visual tone the activity row renders. */
export const formatActivityRow = (
  row: ActivityRowForDisplay,
  context: ActivityFormatContext = {},
): FormattedActivityRow => {
  const actorLabel = formatActivityActor(row);
  const details: ActivityDetailItem[] = actorLabel
    ? [{ kind: "text", label: actorLabel }]
    : [];
  const metadata = isRecord(row.metadata) ? row.metadata : {};
  const lookups = buildLookupMaps(context);
  const roleName = (id: unknown) =>
    typeof id === "string" ? (lookups.roles.get(id) ?? shortId(id)) : null;
  const memberName = (id: unknown) =>
    typeof id === "string" ? (lookups.members.get(id) ?? null) : null;
  const invitation = row.targetId
    ? lookups.invitations.get(row.targetId)
    : null;
  const baseSubject = row.summary?.trim() || row.event?.name || null;
  const fallback = activityTypeLabel(row.type);
  let title: FormattedActivityRow["title"] = { prefix: fallback };
  let tone: FormattedActivityRow["tone"] = activityTone(row.type);

  switch (row.type) {
    case "workspace.created":
      title = { prefix: "created workspace", subject: baseSubject };
      break;
    case "workspace.updated": {
      const fieldChanges = readChangedFields(metadata);
      const first = fieldChanges[0];
      if (fieldChanges.length === 1 && first) {
        title = {
          prefix: "changed workspace",
          subject: humanizeField(first.field),
        };
        details.push({
          kind: "transition",
          from: first.change.from,
          to: first.change.to,
        });
      } else if (fieldChanges.length > 1) {
        title = { prefix: "updated workspace", subject: baseSubject };
        details.push(...fieldTransitionDetails(fieldChanges));
      } else {
        title = { prefix: "updated workspace", subject: baseSubject };
      }
      break;
    }
    case "workspace.member_invited": {
      const email = readString(metadata.email) ?? invitation?.email ?? null;
      const invitedRole =
        roleName(readString(metadata.role_id)) ??
        invitation?.role?.name ??
        null;
      title = email
        ? {
            prefix: "invited",
            subject: email,
            suffix: invitedRole ? ` as ${invitedRole}` : undefined,
          }
        : { prefix: baseSubject ?? "invited a member" };
      details.push({
        kind: "text",
        label: "Email sent · pending acceptance",
        tone: "muted",
      });
      break;
    }
    case "workspace.invitation_revoked": {
      title = invitation?.email
        ? { prefix: "revoked invitation for", subject: invitation.email }
        : { prefix: "revoked an invitation" };
      const reason = readString(metadata.reason);
      if (reason === "superseded_by_resend") {
        details.push({
          kind: "text",
          label: "Replaced by a new invitation",
          tone: "muted",
        });
      }
      break;
    }
    case "workspace.member_joined": {
      const targetName = memberName(row.targetId) ?? actorLabel;
      title = {
        prefix: targetName ? "" : "joined the workspace",
        subject: targetName,
        suffix: targetName ? " joined the workspace" : undefined,
      };
      const joinedRole = roleName(readString(metadata.role_id));
      if (joinedRole) details.push({ kind: "text", label: joinedRole });
      break;
    }
    case "workspace.member_role_changed": {
      const targetName = memberName(row.targetId) ?? "a member";
      title = {
        prefix: "changed",
        subject: `${targetName}'s`,
        suffix: " role",
      };
      const roleChange = readChange(metadata.role_id);
      if (roleChange) {
        details.push({
          kind: "transition",
          from: roleName(roleChange.from) ?? shortId(roleChange.from),
          to: roleName(roleChange.to) ?? shortId(roleChange.to),
        });
      }
      break;
    }
    case "workspace.member_removed": {
      const targetName = memberName(row.targetId);
      title = targetName
        ? {
            prefix: "removed",
            subject: targetName,
            suffix: " from the workspace",
          }
        : { prefix: "removed a member from the workspace" };
      break;
    }
    case "workspace.member_left": {
      const targetName = memberName(row.targetId) ?? actorLabel;
      title = targetName
        ? {
            prefix: "",
            subject: targetName,
            suffix: " left the workspace",
          }
        : { prefix: "left the workspace" };
      break;
    }
    case "workspace.ownership_transferred": {
      const newOwnerName = memberName(readString(metadata.to_membership_id));
      const demotedRole = roleName(readString(metadata.demoted_to_role_id));
      title = newOwnerName
        ? {
            prefix: "transferred ownership to",
            subject: newOwnerName,
            suffix: demotedRole ? ` and became ${demotedRole}` : undefined,
          }
        : { prefix: baseSubject ?? "transferred workspace ownership" };
      break;
    }
    case "event.membership_granted": {
      const targetName = memberName(
        readString(metadata.workspace_membership_id),
      );
      title = {
        prefix: targetName ? "granted event access to" : "granted event access",
        subject: targetName,
      };
      const grantedRole = roleName(readString(metadata.role_id));
      if (grantedRole) details.push({ kind: "text", label: grantedRole });
      break;
    }
    case "event.membership_revoked":
      title = { prefix: "revoked event access" };
      break;
    case "role.created":
      title = { prefix: "created role", subject: baseSubject };
      details.push(permissionCountDetail(metadata.initial_permission_count));
      break;
    case "role.updated":
      title = { prefix: "updated role", subject: baseSubject };
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      break;
    case "role.permissions_changed": {
      title = { prefix: "updated permissions for", subject: baseSubject };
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
      break;
    }
    case "role.deleted":
      title = { prefix: "deleted role", subject: baseSubject };
      tone = "red";
      break;
    case "role.restored":
      title = { prefix: "restored role", subject: baseSubject };
      tone = "green";
      break;
    case "file.uploaded":
      title = {
        prefix: "uploaded",
        subject: baseSubject,
        suffix: row.event ? undefined : " to the workspace",
      };
      details.push(fileSizeDetail(metadata.size_bytes));
      break;
    case "file.linked": {
      const targetType = readString(metadata.target_type);
      title = {
        prefix: "linked",
        subject: baseSubject,
        suffix: targetType === "workspace" ? " to the workspace" : undefined,
      };
      break;
    }
    case "file.replaced": {
      const targetType = readString(metadata.target_type);
      title = {
        prefix: "replaced",
        subject: baseSubject,
        suffix: targetType === "workspace" ? " on the workspace" : undefined,
      };
      break;
    }
    case "file.unlinked":
      title = { prefix: "unlinked a file" };
      break;
    case "file.deleted":
      title = { prefix: "deleted", subject: baseSubject };
      tone = "red";
      break;
    case "event.created":
      title = { prefix: "created event", subject: baseSubject };
      break;
    case "event.updated":
      title = { prefix: "updated event", subject: baseSubject };
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      break;
    case "event.archived":
      title = { prefix: "archived event", subject: baseSubject };
      tone = "gray";
      break;
    case "event.restored":
      title = { prefix: "restored event", subject: baseSubject };
      tone = "green";
      break;
    case "event.deleted":
      title = { prefix: "deleted event", subject: baseSubject };
      tone = "red";
      break;
    case "event.date_created":
      title = { prefix: "created event date", subject: baseSubject };
      details.push(dateWindowDetail(metadata.starts_at, metadata.ends_at));
      break;
    case "event.date_updated":
      title = { prefix: "updated an event date" };
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      break;
    case "event.date_removed":
      title = { prefix: "removed an event date" };
      tone = "red";
      break;
    case "event.image_added":
      title = { prefix: "added an event image" };
      break;
    case "event.image_changed":
      title = { prefix: "changed an event image" };
      break;
    case "event.image_removed":
      title = { prefix: "removed an event image" };
      tone = "red";
      break;
    case "attendee.created":
      title = { prefix: "added attendee", subject: baseSubject };
      break;
    case "attendee.updated": {
      const changed = readChangedMarkers(metadata);
      title = {
        prefix: "updated attendee",
        subject: baseSubject,
      };
      if (changed.length > 0) {
        details.push({ kind: "text", label: changedFieldsLabel(changed) });
      }
      break;
    }
    case "attendee.approved":
      title = { prefix: "approved attendee", subject: baseSubject };
      tone = "green";
      break;
    case "attendee.declined":
      title = { prefix: "declined attendee", subject: baseSubject };
      tone = "red";
      break;
    case "attendee.moved_guestlist": {
      title = { prefix: "moved attendee", subject: baseSubject };
      const from = readString(metadata.from_display_id);
      const to = readString(metadata.to_display_id);
      if (from && to) details.push({ kind: "transition", from, to });
      break;
    }
    case "attendee.deleted":
      title = { prefix: "deleted attendee", subject: baseSubject };
      tone = "red";
      break;
    case "attendee.restored":
      title = { prefix: "restored attendee", subject: baseSubject };
      tone = "green";
      break;
    case "attendee.note_added":
      title = { prefix: "added a note", subject: baseSubject };
      break;
    case "attendee.note_updated":
      title = { prefix: "edited a note", subject: baseSubject };
      break;
    case "attendee.related_added":
      title = {
        prefix: "linked",
        subject: baseSubject,
        suffix: " to another attendee",
      };
      tone = "green";
      break;
    case "attendee.related_removed":
      title = {
        prefix: "unlinked",
        subject: baseSubject,
        suffix: " from another attendee",
      };
      tone = "red";
      break;
    case "attendee.custom_field_value_updated":
      title = { prefix: "updated a custom field for", subject: baseSubject };
      break;
    case "assigned_item.created":
      title = { prefix: "assigned an item to", subject: baseSubject };
      tone = "green";
      break;
    case "assigned_item.removed":
      title = { prefix: "removed an assigned item from", subject: baseSubject };
      tone = "red";
      break;
    case "partner.created":
      title = { prefix: "created partner", subject: baseSubject };
      tone = "green";
      break;
    case "partner.updated":
      title = { prefix: "updated partner", subject: baseSubject };
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      details.push(...changedFieldDetails(readChangedFlagMarkers(metadata)));
      break;
    case "partner.archived":
      title = { prefix: "archived partner", subject: baseSubject };
      tone = "gray";
      break;
    case "partner.restored":
      title = { prefix: "restored partner", subject: baseSubject };
      tone = "green";
      break;
    case "partner_contact.created":
      title = { prefix: "added contact for", subject: baseSubject };
      tone = "green";
      break;
    case "partner_contact.updated":
      title = { prefix: "updated contact for", subject: baseSubject };
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      details.push(...changedFieldDetails(readChangedFlagMarkers(metadata)));
      break;
    case "partner_contact.archived":
      title = { prefix: "archived contact for", subject: baseSubject };
      tone = "gray";
      break;
  }

  const summary = [title.prefix, title.subject, title.suffix]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    summary: summary || fallback,
    title,
    actorLabel,
    details: details.filter(isUsefulDetail),
    secondary: row.event?.name ?? null,
    icon: activityTypeIcon(row.type),
    tone,
  };
};

const formatActivityActor = (row: ActivityRowForDisplay): string | null => {
  if (row.actorLabel) return row.actorLabel;
  if (row.actorUser) {
    const name = [row.actorUser.firstName, row.actorUser.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    return name || row.actorUser.email || null;
  }
  return null;
};

const activityTone = (type: string): FormattedActivityRow["tone"] => {
  if (type.includes("deleted") || type.includes("revoked")) return "red";
  if (type.includes("restored") || type.includes("created")) return "green";
  if (type.startsWith("role.") || type.includes("permissions")) return "blue";
  if (type.startsWith("file.")) return "gray";
  if (type.startsWith("event.")) return "purple";
  return "blue";
};

const buildLookupMaps = (context: ActivityFormatContext) => ({
  actors: new Map(
    (context.actors ?? []).map((actor) => [actor.id, actor.label]),
  ),
  invitations: new Map(
    (context.invitations ?? []).map((invitation) => [
      invitation.id,
      invitation,
    ]),
  ),
  members: new Map(
    (context.members ?? []).map((member) => [member.id, member.label]),
  ),
  roles: new Map((context.roles ?? []).map((role) => [role.id, role.name])),
});

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

const readStringArray = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

const UNSET_ACTIVITY_VALUE = "Not set";

const readChange = (value: unknown): { from: string; to: string } | null => {
  if (!value || typeof value !== "object") return null;
  const from = readChangeValue((value as { from?: unknown }).from);
  const to = readChangeValue((value as { to?: unknown }).to);
  return from !== null && to !== null ? { from, to } : null;
};

const readChangeValue = (value: unknown): string | null =>
  typeof value === "string"
    ? value
    : typeof value === "boolean"
      ? String(value)
      : value === null
        ? UNSET_ACTIVITY_VALUE
        : null;

const permissionCountDetail = (value: unknown): ActivityDetailItem => ({
  kind: "text",
  label:
    typeof value === "number"
      ? `${value} permissions`
      : "Permission set created",
  tone: "muted",
});

const fileSizeDetail = (value: unknown): ActivityDetailItem => ({
  kind: "text",
  label: typeof value === "number" ? formatBytes(value) : "File attached",
  tone: "muted",
});

const dateWindowDetail = (
  startsAt: unknown,
  endsAt: unknown,
): ActivityDetailItem => {
  const start = readString(startsAt);
  const end = readString(endsAt);
  if (!start || !end) return { kind: "text", label: "Date scheduled" };
  return {
    kind: "text",
    label: `${formatShortDateTime(start)} - ${formatShortDateTime(end)}`,
  };
};

type FieldChange = { field: string; change: { from: string; to: string } };

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  email: "Email",
  email_domain: "Email domain",
  guestlist_id: "Guestlist",
  isPrimary: "Primary contact",
  slug: "Slug",
  description: "Description",
  timezone: "Timezone",
  default_timezone: "Default timezone",
  default_locale: "Default locale",
  start_of_week: "Start of week",
  starts_at: "Starts at",
  ends_at: "Ends at",
  status: "Status",
  visibility: "Visibility",
  scope: "Scope",
};

const humanizeField = (field: string): string =>
  FIELD_LABELS[field] ??
  field.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const readChangedFields = (
  metadata: Record<string, unknown>,
): FieldChange[] => {
  const fields: FieldChange[] = [];
  for (const [field, value] of Object.entries(metadata)) {
    const change = readChange(value);
    if (change) fields.push({ field, change });
  }
  return fields;
};

/**
 * Field markers from an attendee delta. Free-text/secret fields are recorded as
 * `{ field: { changed: true } }` (no raw value, per spec 0029 §Activity Log), so
 * a value transition is not available; this only surfaces which fields changed.
 */
const readChangedMarkers = (metadata: Record<string, unknown>): string[] => {
  const fields: string[] = [];
  for (const [field, value] of Object.entries(metadata)) {
    if (isRecord(value) && (value.changed === true || "from" in value)) {
      fields.push(field);
    }
  }
  return fields;
};

const readChangedFlagMarkers = (
  metadata: Record<string, unknown>,
): string[] => {
  const fields: string[] = [];
  for (const [field, value] of Object.entries(metadata)) {
    if (isRecord(value) && value.changed === true) fields.push(field);
  }
  return fields;
};

const changedFieldsLabel = (fields: readonly string[]): string => {
  const limit = 3;
  const shown = fields.slice(0, limit).map(humanizeField).join(", ");
  return fields.length > limit ? `${shown} +${fields.length - limit}` : shown;
};

const changedFieldDetails = (
  fields: readonly string[],
): ActivityDetailItem[] =>
  fields.length > 0
    ? [{ kind: "text", label: changedFieldsLabel(fields) }]
    : [];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const fieldTransitionDetails = (
  fields: readonly FieldChange[],
): ActivityDetailItem[] => {
  if (fields.length === 0) return [];
  const limit = 2;
  const items: ActivityDetailItem[] = [];
  for (const { field, change } of fields.slice(0, limit)) {
    items.push({
      kind: "transition",
      from: `${humanizeField(field)}: ${change.from}`,
      to: change.to,
    });
  }
  if (fields.length > limit) {
    items.push({
      kind: "text",
      label: `+${fields.length - limit} more`,
      tone: "muted",
    });
  }
  return items;
};

const isUsefulDetail = (item: ActivityDetailItem): boolean => {
  if (item.kind === "text") return item.label.trim().length > 0;
  if (item.kind === "transition") return item.from !== item.to;
  return item.label.trim().length > 0;
};

const shortId = (value: string): string =>
  value.length > 8 ? `${value.slice(0, 8)}...` : value;

const formatBytes = (value: number): string => {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
};

const formatShortDateTime = (value: string): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
