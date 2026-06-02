import { formatAttendeeActivity } from "@/modules/workspaces/activity/lib/activity-format/attendees";
import {
  buildLookupMaps,
  isRecord,
  isUsefulDetail,
  shortId,
} from "@/modules/workspaces/activity/lib/activity-format/metadata";
import { formatPartnerActivity } from "@/modules/workspaces/activity/lib/activity-format/partners";
import { formatRoleFileEventActivity } from "@/modules/workspaces/activity/lib/activity-format/roles-files-events";
import type {
  ActivityFormatParts,
  ActivityFormatterResult,
} from "@/modules/workspaces/activity/lib/activity-format/types";
import { formatWorkspaceActivity } from "@/modules/workspaces/activity/lib/activity-format/workspace";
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

const ACTIVITY_FORMATTERS = [
  formatWorkspaceActivity,
  formatRoleFileEventActivity,
  formatAttendeeActivity,
  formatPartnerActivity,
] as const;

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
  const parts: ActivityFormatParts = {
    row,
    metadata,
    details,
    lookups,
    roleName,
    memberName,
    invitation: invitation ?? null,
    actorLabel,
    baseSubject,
  };
  const formatted = formatActivityParts(parts);
  const title = formatted?.title ?? { prefix: fallback };
  const tone = formatted?.tone ?? activityTone(row.type);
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

const formatActivityParts = (
  parts: ActivityFormatParts,
): ActivityFormatterResult => {
  for (const formatter of ACTIVITY_FORMATTERS) {
    const formatted = formatter(parts);
    if (formatted) return formatted;
  }
  return null;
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
