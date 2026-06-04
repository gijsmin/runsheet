import type { ActivityLookupMaps } from "@/modules/workspaces/activity/lib/activity-format/types";
import type {
  ActivityDetailItem,
  ActivityFormatContext,
} from "@/modules/workspaces/activity/lib/activity-model";

export type FieldChange = {
  field: string;
  change: { from: string; to: string };
};

const UNSET_ACTIVITY_VALUE = "Not set";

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

export const buildLookupMaps = (
  context: ActivityFormatContext,
): ActivityLookupMaps => ({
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

export const readString = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

export const readStringArray = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

export const readChange = (
  value: unknown,
): { from: string; to: string } | null => {
  if (!value || typeof value !== "object") return null;
  const from = readChangeValue((value as { from?: unknown }).from);
  const to = readChangeValue((value as { to?: unknown }).to);
  return from !== null && to !== null ? { from, to } : null;
};

export const readChangedFields = (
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
 * Reads the attendee-audit before/after shape
 * `{ old_display_value, new_display_value }` into a `{ from, to }` transition.
 * Distinct from `readChange` (which reads the legacy `{ from, to }` shape used
 * by `event.updated`). A cleared value (`null`) renders as "Not set".
 */
export const readDisplayChange = (
  value: unknown,
): { from: string; to: string } | null => {
  if (!isRecord(value)) return null;
  if (!("old_display_value" in value) && !("new_display_value" in value)) {
    return null;
  }
  const from = readChangeValue(value.old_display_value);
  const to = readChangeValue(value.new_display_value);
  return from !== null && to !== null ? { from, to } : null;
};

/** Collects every `{ old_display_value, new_display_value }` field delta. */
export const readDisplayFieldChanges = (
  metadata: Record<string, unknown>,
): FieldChange[] => {
  const fields: FieldChange[] = [];
  for (const [field, value] of Object.entries(metadata)) {
    const change = readDisplayChange(value);
    if (change) fields.push({ field, change });
  }
  return fields;
};

/**
 * Field markers from an attendee delta. Free-text/secret fields are recorded as
 * `{ field: { changed: true } }` (no raw value, per spec 0029 §Activity Log), so
 * a value transition is not available; this only surfaces which fields changed.
 */
export const readChangedMarkers = (
  metadata: Record<string, unknown>,
): string[] => {
  const fields: string[] = [];
  for (const [field, value] of Object.entries(metadata)) {
    if (isRecord(value) && (value.changed === true || "from" in value)) {
      fields.push(field);
    }
  }
  return fields;
};

export const readChangedFlagMarkers = (
  metadata: Record<string, unknown>,
): string[] => {
  const fields: string[] = [];
  for (const [field, value] of Object.entries(metadata)) {
    if (isRecord(value) && value.changed === true) fields.push(field);
  }
  return fields;
};

export const changedFieldsLabel = (fields: readonly string[]): string => {
  const limit = 3;
  const shown = fields.slice(0, limit).map(humanizeField).join(", ");
  return fields.length > limit ? `${shown} +${fields.length - limit}` : shown;
};

export const changedFieldDetails = (
  fields: readonly string[],
): ActivityDetailItem[] =>
  fields.length > 0
    ? [{ kind: "text", label: changedFieldsLabel(fields) }]
    : [];

export const fieldTransitionDetails = (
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

export const permissionCountDetail = (value: unknown): ActivityDetailItem => ({
  kind: "text",
  label:
    typeof value === "number"
      ? `${value} permissions`
      : "Permission set created",
  tone: "muted",
});

export const fileSizeDetail = (value: unknown): ActivityDetailItem => ({
  kind: "text",
  label: typeof value === "number" ? formatBytes(value) : "File attached",
  tone: "muted",
});

export const dateWindowDetail = (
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

export const humanizeField = (field: string): string =>
  FIELD_LABELS[field] ??
  field.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isUsefulDetail = (item: ActivityDetailItem): boolean => {
  if (item.kind === "text") return item.label.trim().length > 0;
  if (item.kind === "transition") return item.from !== item.to;
  return item.label.trim().length > 0;
};

export const shortId = (value: string): string =>
  value.length > 8 ? `${value.slice(0, 8)}...` : value;

const readChangeValue = (value: unknown): string | null =>
  typeof value === "string"
    ? value
    : typeof value === "boolean"
      ? String(value)
      : value === null
        ? UNSET_ACTIVITY_VALUE
        : null;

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
