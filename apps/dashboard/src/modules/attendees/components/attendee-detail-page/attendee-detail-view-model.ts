import { type TranslationKey, translate } from "@runsheet/i18n";
import type { AttendeeRelationType } from "@runsheet/validation";
import type { ActivityRowForDisplay } from "@/modules/activity/lib/activity-feed";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";
import {
  type AttendeeDateSummary,
  formatAttendeeDatesMeta,
  summarizeAttendeeDates,
} from "@/modules/attendees/lib/attendee-date-summary";
import { formatCustomFieldDisplay } from "@/modules/attendees/lib/attendee-detail-fields";
import {
  pickLatestIso,
  shortDate,
  shortDateTime,
} from "@/modules/attendees/lib/attendee-detail-format";
import {
  itemsCountLabel,
  unitsCountLabel,
} from "@/modules/attendees/lib/attendee-detail-item-counts";
import {
  type AssignedItemGroup,
  type AssignedItemsSummary,
  groupAttendeeDetailItems,
  summarizeAttendeeDetailItems,
} from "@/modules/attendees/lib/attendee-detail-items";
import {
  type AttendeeStatusLabelKey,
  getAttendeeStatusLabelKey,
} from "@/modules/attendees/lib/attendee-detail-status";
import type {
  CustomFieldValueEntry,
  FieldValue,
} from "@/modules/attendees/lib/attendee-form-model";
import {
  type LifecycleTone,
  lifecycleStageLabelKey,
  lifecycleStageTone,
} from "@/modules/attendees/lib/attendee-lifecycle-stage";
import { formatRemarkTimestamp } from "@/modules/attendees/lib/attendee-remark-timestamp";
import {
  isRelationTypeKey,
  relationTypeLabelKey,
} from "@/modules/attendees/lib/relation-type";
import { isRenderedStatus } from "@/modules/attendees/lib/status-groups";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/* ----------------------------------------------------------- View-model types */
/**
 * Presentational view model for `AttendeeDetailPage`. The shape is the contract
 * between the page component, the Storybook fixture (`ATTENDEE_DETAIL_SAMPLE`),
 * and the real-data adapter (`mapAttendeeDetailToViewModel`).
 */

export type { LifecycleTone };

export type DetailField = {
  key: string;
  value: string;
  /** Custom field id — present for real, editable rows (omitted in the sample). */
  fieldId?: string;
};

/**
 * The two-level grouped item model (parent group → date allocations) + its
 * summary live in `lib/attendee-detail-items` (pure, unit-tested). Re-exported
 * here so the page row/panels import the row contract from the view model.
 */
export type { AssignedItemGroup } from "@/modules/attendees/lib/attendee-detail-items";

type SummaryRow = {
  key: string;
  value: string;
  /** When set, the value renders as a status dot + label. */
  status?: LifecycleTone;
};

export type RelatedAttendee = {
  /** Relationship link id (React key). */
  id: string;
  /** The related attendee's UUID — the add/remove/edit mutation target. */
  attendeeId: string;
  name: string;
  /** Editable relation key when known (drives the edit dialog), else null. */
  relationType: AttendeeRelationType | null;
  /** Relationship label (slightly stronger than the rest of the meta line). */
  relation: string;
  /** Remaining meta segments shown after the relation, dot-separated. */
  meta: string[];
};

/**
 * One internal remark, in view-model form. The optional fields drive the richer
 * remark card and are absent from the simplest fixtures.
 */
export type Remark = {
  /** The remark id — also the edit/delete mutation target. */
  id: string;
  author: string;
  initials: string;
  when: string;
  body: string;
  /** Author's workspace title/team at read time (e.g. "Production"). */
  role?: string | undefined;
  /** True when the remark was edited after creation (updatedAt ≠ createdAt). */
  edited?: boolean | undefined;
  /** Stable seed for the author's colored avatar (createdBy id, else remark id). */
  seed?: string | undefined;
};

/**
 * One parsed activity row for the History tab + Overview "Latest history" card.
 * Reuses the shared activity display model (`ActivityRowForDisplay`) so the
 * attendee feed renders through the same `ActivityRow` / `ActivityTimeline` /
 * `ActivityCompactList` primitives as the Workspace Activity page. The required
 * `id` satisfies the keyed list + `ActivityTimeline` row constraint.
 */
export type AttendeeHistoryRow = ActivityRowForDisplay & { id: string };

export type AttendeeDetailData = {
  event: { name: string; mark: string };
  user: { name: string; initials: string };
  attendee: {
    name: string;
    displayId: string;
    email: string;
    status: LifecycleTone;
    statusLabel: string;
    /** Header meta line, e.g. "6 dates · 2 show days" — absent for single-date events. */
    datesSummaryLabel?: string | undefined;
  };
  /** Always-visible detail fields. */
  details: DetailField[];
  /** Fields revealed by "Show N more fields". */
  detailsOverflow: DetailField[];
  /** Parent item groups (each with its date allocations). */
  assignedItems: AssignedItemGroup[];
  /** Total active assigned copies (PENDING+APPROVED) — the header/tab/summary count, NOT the group count. */
  assignedItemsTotal: number;
  /** Active-assigned breakdown ({ total, approved, pending }) for the assigned-items summary line. */
  assignedItemsSummary: AssignedItemsSummary;
  summary: SummaryRow[];
  related: RelatedAttendee[];
  remarks: Remark[];
  /** Full activity feed (History tab). The Overview "Latest history" shows the first 5. */
  history: readonly AttendeeHistoryRow[];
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

/**
 * Optional quick-edit capability for grouped assigned items, injected by the
 * route container (absent in Storybook → rows render read-only). Permission
 * flags gate which actions a row offers; `busyGroupKey` is the group currently
 * mutating (its controls disable). Each handler resolves `true` on success so
 * the row can leave edit mode only when the change persisted.
 */
export type AttendeeDetailItemEditing = {
  /** `item.assign`: edit allocation quantities + remove group. */
  canManage: boolean;
  /** `item.approve`: approve / decline / revoke. */
  canApprove: boolean;
  /** `item.issue`: issue / undo-issue (0035) — gates both directions. */
  canIssue: boolean;
  /** Group key of the in-flight mutation, or null when idle. */
  busyGroupKey: string | null;
  /**
   * Per-item valid event dates (the item's `item.assign` targeting), keyed by
   * item id — the source for the expanded editor's Add date(s) options. An item
   * absent from the map (or mapping to `[]`, e.g. not date-specific) offers no
   * Add date(s) affordance. Absent in Storybook read-only paths.
   */
  itemDateOptionsByItemId: ReadonlyMap<string, readonly EventDateOption[]>;
  /** Persist an expanded row's staged per-allocation quantities (one batched save). */
  onSaveAllocations: (
    group: AssignedItemGroup,
    desiredByKey: ReadonlyMap<string, number>,
  ) => Promise<boolean>;
  onRemoveGroup: (group: AssignedItemGroup) => Promise<boolean>;
  onApprove: (group: AssignedItemGroup) => Promise<boolean>;
  onDecline: (group: AssignedItemGroup) => Promise<boolean>;
  onRevoke: (group: AssignedItemGroup) => Promise<boolean>;
  /**
   * Cell- and bulk-scoped status changes on explicit copy ids (the allocation
   * popover's own copies, or every visible pending copy). `busyKey` is the
   * triggering control's key (a `cellKey` or a bulk sentinel) — it flows into
   * `busyGroupKey` so that control can show its in-flight state. Gated by
   * `canApprove`.
   */
  onApproveRecords: (busyKey: string, ids: string[]) => Promise<boolean>;
  onDeclineRecords: (busyKey: string, ids: string[]) => Promise<boolean>;
  onRevokeRecords: (busyKey: string, ids: string[]) => Promise<boolean>;
  /**
   * Issue / undo-issue explicit copy ids (0035). The cell popover passes its own
   * issuable/issued copies; the row menu passes the group's issuable ids ("issue
   * remaining"). `busyKey` is the triggering control's key. Gated by `canIssue`.
   */
  onIssueRecords: (busyKey: string, ids: string[]) => Promise<boolean>;
  onUndoIssueRecords: (busyKey: string, ids: string[]) => Promise<boolean>;
  /**
   * "Approve & issue" (0035): approve the pending copies in `approveIds`, then
   * issue every copy in `issueIds` (pending + already-approved unissued), under
   * one in-flight guard. Gated by `canApprove` + `canIssue`. `busyKey` is the
   * triggering control's key.
   */
  onApproveAndIssueRecords: (
    busyKey: string,
    ids: { approveIds: readonly string[]; issueIds: readonly string[] },
  ) => Promise<boolean>;
  /**
   * Set one cell's approved quantity to `target` (the popover stepper, called
   * debounced). Increasing assigns new approved copies; decreasing revokes the
   * oldest unissued approved copies (`revocableIds`). Approved-only —
   * pending/requested untouched, and issued copies are never revoked (0035).
   */
  onSetApprovedQuantity: (
    busyKey: string,
    params: {
      itemId: string;
      eventDateId: string | null;
      approvedIds: readonly string[];
      revocableIds?: readonly string[];
      target: number;
    },
  ) => Promise<boolean>;
};

/* ------------------------------------------------------------- Adapter inputs */

type ViewerLike = {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
} | null;

export type AttendeeDetailViewModelInput = {
  record: AttendeeDetailRecord;
  event: {
    name: string;
    timezone: string;
    /** Every date on the event — the denominator for "attending dates / show days". */
    dates: readonly { isShowDay: boolean }[];
  };
  viewer: ViewerLike;
  /** The attendee's guestlist active custom fields (sorted) — drives the detail rows. */
  activeFields: readonly CustomFieldRecord[];
  /** Stored value per active field id (filled or empty). */
  storedById: ReadonlyMap<string, FieldValue>;
  /**
   * Whether the viewer holds `checkin.view` — gates the read-only check-in row.
   * Fail-closed: omitted/false hides the row (matches the backend nulling
   * `activeCheckIn` without the key).
   */
  canViewCheckIn?: boolean | undefined;
  /**
   * Most recent activity timestamp for this attendee (newest feed row), used to
   * keep "Last updated" honest: the record's own `updatedAt` only moves on
   * direct field edits, not on item/remark/related changes. Optional — the
   * record's `updatedAt` is the floor when this is absent (e.g. Storybook).
   */
  latestActivityAt?: string | null;
};

/* ----------------------------------------------------------------- Formatters */
// `shortDate` / `shortDateTime` live in `lib/attendee-detail-format` (shared with
// the activity → history mapper). English-only, fixed en-US locale, event timezone.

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

/**
 * Read-only check-in value for the summary row: the localized check-in time
 * (with the actor when known), or "Not checked in". Only ever called when the
 * viewer holds `checkin.view` (the row is otherwise omitted).
 */
const formatCheckInValue = (
  activeCheckIn: AttendeeDetailRecord["activeCheckIn"],
  timeZone: string,
): string => {
  if (!activeCheckIn) {
    return translate("attendees.detail.page.checkInNotCheckedIn");
  }
  const when = shortDateTime(activeCheckIn.checkedInAt, timeZone);
  const by = personName(activeCheckIn.checkedInBy);
  return by
    ? translate("attendees.detail.page.checkInWithActor", { when, name: by })
    : when;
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
  checkboxYes: translate("attendees.fields.checkboxYes"),
  multiSelectSeparator: translate("attendees.overview.multiSelectSeparator"),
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
  record.relatedAttendees.map((link) => {
    // Only a known relation key is editable; humanize it via i18n. Unknown
    // strings (or null) fall back verbatim with no editable key.
    const relationType = isRelationTypeKey(link.relationType)
      ? link.relationType
      : null;
    return {
      id: link.id,
      attendeeId: link.attendee.id,
      name: link.attendee.name,
      relationType,
      relation: relationType
        ? translate(relationTypeLabelKey(relationType) as TranslationKey)
        : (link.relationType ??
          translate("attendees.detail.page.relationFallback")),
      meta: [link.attendee.guestlist.name, statusLabel(link.attendee.status)],
    };
  });

const mapRemarks = (record: AttendeeDetailRecord, timeZone: string): Remark[] =>
  record.remarks.map((remark) => ({
    id: remark.id,
    author: personName(remark.createdBy),
    initials: personInitials(remark.createdBy),
    when: formatRemarkTimestamp(remark.createdAt, timeZone),
    body: remark.body,
    role: remark.createdByTitle ?? undefined,
    edited: remark.updatedAt !== remark.createdAt,
    seed: remark.createdBy?.id ?? remark.id,
  }));

/**
 * Groups the raw assigned-item records into one row per logical item (item +
 * event date). Pending/approved only; declined/revoked are excluded. Grouping,
 * counts, and status live in `lib/attendee-detail-items` (pure + unit-tested),
 * so the presentational components never compute grouping inline.
 */
const mapAssignedItems = (record: AttendeeDetailRecord): AssignedItemGroup[] =>
  groupAttendeeDetailItems(record.assignedItems);

/** "3 items · 32 units" — distinct types and total copies, both plural-safe. */
const itemsUnitsText = (assigned: AssignedItemsSummary): string => {
  const items = itemsCountLabel(assigned.items);
  const units = unitsCountLabel(assigned.total);
  return `${translate(items.key, items.params)} · ${translate(units.key, units.params)}`;
};

/** "6 of 17" — attending count over the event total. */
const ofTotalText = (count: number, total: number): string =>
  translate("attendees.detail.page.summaryOfTotal", { count, total });

const mapSummary = (
  record: AttendeeDetailRecord,
  timeZone: string,
  assigned: AssignedItemsSummary,
  remarksCount: number,
  lastUpdatedAt: string,
  dateSummary: AttendeeDateSummary,
  canViewCheckIn: boolean,
): SummaryRow[] => [
  {
    key: translate("attendees.detail.page.summaryStatus"),
    // Derived lifecycle (incl. Issued/Checked-in) drives the status display so
    // it stays consistent with the header badge; the backend computes precedence.
    value: translate(lifecycleStageLabelKey(record.lifecycleStage)),
    status: lifecycleStageTone(record.lifecycleStage),
  },
  // Read-only check-in detail (time + actor), only when the viewer may see it.
  ...(canViewCheckIn
    ? [
        {
          key: translate("attendees.detail.page.summaryCheckIn"),
          value: formatCheckInValue(record.activeCheckIn, timeZone),
        },
      ]
    : []),
  {
    key: translate("attendees.detail.page.summaryList"),
    value: record.guestlist.name,
  },
  // Attendee-date rows — only meaningful for multi-date events (and show days
  // only when the event actually has any).
  ...(dateSummary.totalDates > 1
    ? [
        {
          key: translate("attendees.detail.page.summaryAttendingDates"),
          value: ofTotalText(
            dateSummary.attendingDates,
            dateSummary.totalDates,
          ),
        },
      ]
    : []),
  ...(dateSummary.totalShowDays > 0
    ? [
        {
          key: translate("attendees.detail.page.summaryShowDays"),
          value: ofTotalText(
            dateSummary.attendingShowDays,
            dateSummary.totalShowDays,
          ),
        },
      ]
    : []),
  {
    key: translate("attendees.detail.page.summarySubmitted"),
    value: shortDate(record.createdAt, timeZone),
  },
  {
    key: translate("attendees.detail.page.summaryLastUpdated"),
    value: shortDateTime(lastUpdatedAt, timeZone),
  },
  {
    key: translate("attendees.detail.page.summaryAssignedItems"),
    value: itemsUnitsText(assigned),
  },
  {
    key: translate("attendees.detail.page.summaryRemarks"),
    value: String(remarksCount),
  },
];

/* ------------------------------------------------------------- Top-level map */

/**
 * Maps a real `AttendeeDetailRecord` to the page view model. Pure — no hooks —
 * so it is unit-tested directly. `history` is left empty here and injected by
 * the page-model hook from the real activity feed (the record itself carries no
 * activity); every other section is real.
 */
export const mapAttendeeDetailToViewModel = ({
  record,
  event,
  viewer,
  activeFields,
  storedById,
  canViewCheckIn = false,
  latestActivityAt,
}: AttendeeDetailViewModelInput): AttendeeDetailData => {
  const tz = event.timezone;
  const assignedItems = mapAssignedItems(record);
  const assignedItemsSummary = summarizeAttendeeDetailItems(assignedItems);
  const remarks = mapRemarks(record, tz);
  const lastUpdatedAt = pickLatestIso(record.updatedAt, latestActivityAt);
  const dateSummary = summarizeAttendeeDates(record.eventDates, event.dates);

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
      status: lifecycleStageTone(record.lifecycleStage),
      statusLabel: translate(lifecycleStageLabelKey(record.lifecycleStage)),
      datesSummaryLabel: formatAttendeeDatesMeta(dateSummary) ?? undefined,
    },
    details: activeFields
      .filter((field) => field.sticky)
      .map((field) => toDetailRow(field, storedById)),
    detailsOverflow: activeFields
      .filter((field) => !field.sticky)
      .map((field) => toDetailRow(field, storedById)),
    assignedItems,
    assignedItemsTotal: assignedItemsSummary.total,
    assignedItemsSummary,
    summary: mapSummary(
      record,
      tz,
      assignedItemsSummary,
      remarks.length,
      lastUpdatedAt,
      dateSummary,
      canViewCheckIn,
    ),
    related: mapRelated(record),
    remarks,
    history: [],
  };
};
