import { translate } from "@runsheet/i18n";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import {
  getAttendeeStatusLabelKey,
  type AttendeeStatusLabelKey,
} from "@/modules/attendees/lib/attendee-detail-status";
import { isRenderedStatus } from "@/modules/attendees/lib/status-groups";
import type { IconName } from "./attendee-detail-page-icons";

/* ----------------------------------------------------------- View-model types */
/**
 * Presentational view model for `AttendeeDetailPage`. The shape is the contract
 * between the page component, the Storybook fixture (`ATTENDEE_DETAIL_SAMPLE`),
 * and the real-data adapter (`mapAttendeeDetailToViewModel`).
 */

export type LifecycleTone = "pending" | "approved" | "declined" | "issued";

export type DetailField = { key: string; value: string };

export type ItemCategory = "credential" | "vehicle" | "fb";

export type AssignedItem = {
  id: string;
  icon: IconName;
  category: ItemCategory;
  /** Optional leading quantity, e.g. "2×". */
  quantity?: string;
  name: string;
  /** Dot-separated meta segments, e.g. ["Credential", "All-access", "Days 1–3"]. */
  meta: string[];
  /** Optional allocation detail, e.g. "1 of 2 issued". */
  detail?: string;
  status: Extract<LifecycleTone, "pending" | "approved" | "issued">;
};

export type SummaryRow = {
  key: string;
  value: string;
  /** When set, the value renders as a status dot + label. */
  status?: LifecycleTone;
};

export type RelatedAttendee = {
  id: string;
  name: string;
  /** Relationship label (slightly stronger than the rest of the meta line). */
  relation: string;
  /** Remaining meta segments shown after the relation, dot-separated. */
  meta: string[];
};

export type Note = {
  id: string;
  author: string;
  initials: string;
  when: string;
  body: string;
};

export type HistorySegment = { text: string; strong?: boolean };

export type HistoryEntry = {
  id: string;
  dot: "neutral" | "green" | "indigo";
  segments: HistorySegment[];
  when: string;
};

export type AttendeeDetailData = {
  event: { name: string; mark: string };
  user: { name: string; initials: string };
  attendee: {
    name: string;
    displayId: string;
    email: string;
    status: LifecycleTone;
    statusLabel: string;
  };
  /** Always-visible detail fields. */
  details: DetailField[];
  /** Fields revealed by "Show N more fields". */
  detailsOverflow: DetailField[];
  assignedItems: AssignedItem[];
  summary: SummaryRow[];
  related: RelatedAttendee[];
  notes: Note[];
  /** Full history log (History tab). The Overview "Latest history" shows the first 4. */
  history: HistoryEntry[];
};

/* ------------------------------------------------------------- Adapter inputs */

type ViewerLike = {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
} | null;

export type AttendeeDetailViewModelInput = {
  record: AttendeeDetailRecord;
  event: { name: string; timezone: string };
  viewer: ViewerLike;
};

/* ----------------------------------------------------------------- Formatters */
// The detail page is English-only design copy, so dates/labels use a fixed
// en-US locale (matching the approved reference) formatted in the event timezone.

const shortDate = (iso: string, timeZone: string): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone,
  }).format(new Date(iso));

const shortDateTime = (iso: string, timeZone: string): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(new Date(iso));

const personName = (person: ViewerLike): string => {
  if (!person) return "";
  const full = [person.firstName, person.lastName].filter(Boolean).join(" ");
  return full || person.email || "";
};

const personInitials = (person: ViewerLike): string => {
  if (!person) return "";
  const letters = [person.firstName, person.lastName]
    .map((part) => part?.trim()?.[0])
    .filter(Boolean);
  if (letters.length > 0) return letters.join("").toUpperCase();
  return person.email?.[0]?.toUpperCase() ?? "";
};

const lifecycleFromStatus = (status: string): LifecycleTone => {
  if (status === "APPROVED") return "approved";
  if (status === "DECLINED") return "declined";
  return "pending";
};

const statusLabel = (status: string): string => {
  if (isRenderedStatus(status)) {
    const key: AttendeeStatusLabelKey = getAttendeeStatusLabelKey(status);
    return translate(key);
  }
  return status;
};

/* ----------------------------------------------------- Custom-field formatting */

type CustomFieldValue = AttendeeDetailRecord["customFieldValues"][number];
type CustomField = CustomFieldValue["customField"];

const optionLabel = (
  options: CustomField["options"],
  value: string,
): string => {
  if (!Array.isArray(options)) return value;
  for (const option of options) {
    if (
      option &&
      typeof option === "object" &&
      "value" in option &&
      option.value === value &&
      "label" in option &&
      typeof option.label === "string"
    ) {
      return option.label;
    }
  }
  return value;
};

/** Renders a stored custom-field value as display text for the details rows. */
export const formatCustomFieldValue = (
  value: unknown,
  field: CustomField,
  timeZone: string,
): string => {
  if (value === null || value === undefined || value === "") return "—";
  if (field.type === "CHECKBOX") return value ? "Yes" : "No";
  if (field.type === "MULTI_SELECT" && Array.isArray(value)) {
    const labels = value
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => optionLabel(field.options, entry));
    return labels.length > 0 ? labels.join(", ") : "—";
  }
  if (field.type === "SELECT" && typeof value === "string") {
    return optionLabel(field.options, value);
  }
  if (field.type === "DATE" && typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : shortDate(value, timeZone);
  }
  return String(value);
};

/* --------------------------------------------------------------- Sub-mappers */

/** Active custom-field values for the attendee's guestlist, in sort order. */
const orderedActiveFields = (
  record: AttendeeDetailRecord,
): CustomFieldValue[] =>
  record.customFieldValues
    .filter((entry) => entry.customField.status === "ACTIVE")
    .slice()
    .sort((a, b) => a.customField.sortOrder - b.customField.sortOrder);

const toDetailField = (
  entry: CustomFieldValue,
  timeZone: string,
): DetailField => ({
  key: entry.customField.label,
  value: formatCustomFieldValue(entry.value, entry.customField, timeZone),
});

const mapRelated = (record: AttendeeDetailRecord): RelatedAttendee[] =>
  record.relatedAttendees.map((link) => ({
    id: link.id,
    name: link.attendee.name,
    relation: link.relationType ?? "Related",
    meta: [link.attendee.guestlist.name, statusLabel(link.attendee.status)],
  }));

const mapNotes = (record: AttendeeDetailRecord, timeZone: string): Note[] =>
  record.remarks.map((remark) => ({
    id: remark.id,
    author: personName(remark.createdBy),
    initials: personInitials(remark.createdBy),
    when: shortDateTime(remark.createdAt, timeZone),
    body: remark.body,
  }));

type AssignedItemRecord = AttendeeDetailRecord["assignedItems"][number];

const ITEM_CATEGORY: Record<
  string,
  { icon: IconName; category: ItemCategory }
> = {
  ACCESS: { icon: "ic-items", category: "credential" },
  CREDENTIAL: { icon: "ic-items", category: "credential" },
  LOGISTICS: { icon: "ic-car", category: "vehicle" },
  VEHICLE: { icon: "ic-car", category: "vehicle" },
  PARKING: { icon: "ic-car", category: "vehicle" },
  VOUCHER: { icon: "ic-meal", category: "fb" },
  FB: { icon: "ic-meal", category: "fb" },
};

const eventDateLabel = (
  eventDate: AssignedItemRecord["eventDate"],
): string | null => eventDate?.name ?? null;

const mapAssignedItems = (record: AttendeeDetailRecord): AssignedItem[] =>
  record.assignedItems
    // Best-effort: the simplified row only renders pending/approved (no
    // issuance/quantity source yet); declined/revoked are dropped.
    .filter((row) => row.status === "PENDING" || row.status === "APPROVED")
    .map((row) => {
      const visual = (row.item.category &&
        ITEM_CATEGORY[row.item.category]) ?? {
        icon: "ic-items" as IconName,
        category: "credential" as ItemCategory,
      };
      const meta = [row.item.category, eventDateLabel(row.eventDate)].filter(
        (segment): segment is string => Boolean(segment),
      );
      return {
        id: row.id,
        icon: visual.icon,
        category: visual.category,
        name: row.item.name,
        meta,
        status: row.status === "APPROVED" ? "approved" : "pending",
      };
    });

const mapSummary = (
  record: AttendeeDetailRecord,
  timeZone: string,
  assignedCount: number,
  notesCount: number,
): SummaryRow[] => [
  {
    key: "Status",
    value: statusLabel(record.status),
    status: lifecycleFromStatus(record.status),
  },
  { key: "List", value: record.guestlist.name },
  { key: "Submitted", value: shortDate(record.createdAt, timeZone) },
  { key: "Last updated", value: shortDateTime(record.updatedAt, timeZone) },
  { key: "Assigned items", value: String(assignedCount) },
  { key: "Notes", value: String(notesCount) },
];

/* ------------------------------------------------------------- Top-level map */

/**
 * Maps a real `AttendeeDetailRecord` to the page view model. Pure — no hooks —
 * so it is unit-tested directly. History is intentionally empty (the activity
 * feed → timeline mapping is a follow-up); every other section is real.
 */
export const mapAttendeeDetailToViewModel = ({
  record,
  event,
  viewer,
}: AttendeeDetailViewModelInput): AttendeeDetailData => {
  const tz = event.timezone;
  const activeFields = orderedActiveFields(record);
  const assignedItems = mapAssignedItems(record);
  const notes = mapNotes(record, tz);

  return {
    event: {
      name: event.name,
      mark: event.name.trim()[0]?.toUpperCase() ?? "?",
    },
    user: { name: personName(viewer), initials: personInitials(viewer) },
    attendee: {
      name: record.name,
      displayId: record.displayId,
      email: record.email ?? "",
      status: lifecycleFromStatus(record.status),
      statusLabel: statusLabel(record.status),
    },
    details: activeFields
      .filter((entry) => entry.customField.sticky)
      .map((entry) => toDetailField(entry, tz)),
    detailsOverflow: activeFields
      .filter((entry) => !entry.customField.sticky)
      .map((entry) => toDetailField(entry, tz)),
    assignedItems,
    summary: mapSummary(record, tz, assignedItems.length, notes.length),
    related: mapRelated(record),
    notes,
    history: [],
  };
};
