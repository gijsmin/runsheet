import { translate } from "@runsheet/i18n";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import { formatCustomFieldDisplay } from "@/modules/attendees/lib/attendee-detail-fields";
import {
  getAttendeeStatusLabelKey,
  type AttendeeStatusLabelKey,
} from "@/modules/attendees/lib/attendee-detail-status";
import type {
  CustomFieldValueEntry,
  FieldValue,
} from "@/modules/attendees/lib/attendee-form-model";
import { isRenderedStatus } from "@/modules/attendees/lib/status-groups";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import type { IconName } from "./attendee-detail-page-icons";

/* ----------------------------------------------------------- View-model types */
/**
 * Presentational view model for `AttendeeDetailPage`. The shape is the contract
 * between the page component, the Storybook fixture (`ATTENDEE_DETAIL_SAMPLE`),
 * and the real-data adapter (`mapAttendeeDetailToViewModel`).
 */

export type LifecycleTone = "pending" | "approved" | "declined" | "issued";

export type DetailField = {
  key: string;
  value: string;
  /** Custom field id — present for real, editable rows (omitted in the sample). */
  fieldId?: string;
};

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

/**
 * Optional editing capability injected by the route container (absent in
 * Storybook → the page renders read-only). Carries the full active-field set +
 * stored values so a single inline commit can rebuild the value set, plus the
 * save/approve/decline handlers.
 */
export type AttendeeDetailEditing = {
  canEditFields: boolean;
  activeFields: readonly CustomFieldRecord[];
  storedById: ReadonlyMap<string, FieldValue>;
  onSaveName: (value: string) => Promise<unknown>;
  onSaveEmail: (value: string | null) => Promise<unknown>;
  onSaveCustomFields: (entries: CustomFieldValueEntry[]) => Promise<unknown>;
  canApprove: boolean;
  canDecline: boolean;
  onApprove: () => Promise<unknown>;
  onDecline: () => Promise<unknown>;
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
  /** The attendee's guestlist active custom fields (sorted) — drives the detail rows. */
  activeFields: readonly CustomFieldRecord[];
  /** Stored value per active field id (filled or empty). */
  storedById: ReadonlyMap<string, FieldValue>;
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

/* --------------------------------------------------------------- Sub-mappers */

const CUSTOM_FIELD_DISPLAY_LABELS = {
  checkboxYes: "Yes",
  multiSelectSeparator: ", ",
};

/**
 * One detail row for an active guestlist field — filled or empty. The display
 * value reuses the shared `formatCustomFieldDisplay`; an empty value shows "—"
 * in read-only mode (the editable row shows its own placeholder). `fieldId`
 * links the row to its inline editor.
 */
const toDetailRow = (
  field: CustomFieldRecord,
  storedById: ReadonlyMap<string, FieldValue>,
): DetailField => ({
  key: field.label,
  value:
    formatCustomFieldDisplay(
      field,
      storedById.get(field.id) ?? null,
      CUSTOM_FIELD_DISPLAY_LABELS,
    ) || "—",
  fieldId: field.id,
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
  activeFields,
  storedById,
}: AttendeeDetailViewModelInput): AttendeeDetailData => {
  const tz = event.timezone;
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
      .filter((field) => field.sticky)
      .map((field) => toDetailRow(field, storedById)),
    detailsOverflow: activeFields
      .filter((field) => !field.sticky)
      .map((field) => toDetailRow(field, storedById)),
    assignedItems,
    summary: mapSummary(record, tz, assignedItems.length, notes.length),
    related: mapRelated(record),
    notes,
    history: [],
  };
};
