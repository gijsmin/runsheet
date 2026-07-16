import type { AttendeeStatusValue } from "../attendee.types";

export type ApprovalFilterValue = "all" | AttendeeStatusValue;
export type CheckInFilterValue = "all" | "checked-in" | "to-go";

/**
 * Every attendee-list filter, all of them owned by the filter sheet. Search is
 * transient and deliberately not part of this model — it is never persisted.
 * The check-in dimension is evaluated against the selected event date.
 */
export type AttendeeFilterModel = {
  /** Multi-select; empty means every guestlist. */
  guestlistIds: readonly string[];
  approval: ApprovalFilterValue;
  checkIn: CheckInFilterValue;
  needsAttention: boolean;
};

export const DEFAULT_ATTENDEE_FILTER: AttendeeFilterModel = {
  guestlistIds: [],
  approval: "all",
  checkIn: "all",
  needsAttention: false,
};

export type FilterOption<T> = { value: T; label: string };

export const APPROVAL_FILTER_OPTIONS: readonly FilterOption<ApprovalFilterValue>[] =
  [
    { value: "all", label: "All" },
    { value: "PENDING", label: "Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "DECLINED", label: "Declined" },
  ];

export const CHECK_IN_FILTER_OPTIONS: readonly FilterOption<CheckInFilterValue>[] =
  [
    { value: "all", label: "All" },
    { value: "checked-in", label: "Checked in" },
    { value: "to-go", label: "Not checked in" },
  ];

const labelOf = <T>(options: readonly FilterOption<T>[], value: T): string =>
  options.find((option) => option.value === value)?.label ?? "";

const isOption = <T>(
  options: readonly FilterOption<T>[],
  value: unknown,
): value is T => options.some((option) => option.value === value);

/**
 * Safe parse of the persisted model. Only the current shape is accepted —
 * legacy saved filters (single guestlist, delivery radio) are discarded to the
 * default rather than half-translated.
 */
export const parseAttendeeFilter = (
  raw: string | null,
): AttendeeFilterModel => {
  if (!raw) return DEFAULT_ATTENDEE_FILTER;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return DEFAULT_ATTENDEE_FILTER;
  }

  const guestlistIds = Array.isArray(parsed.guestlistIds)
    ? parsed.guestlistIds.filter(
        (id): id is string => typeof id === "string" && id.length > 0,
      )
    : null;
  if (guestlistIds === null) return DEFAULT_ATTENDEE_FILTER;

  return {
    guestlistIds,
    approval: isOption(APPROVAL_FILTER_OPTIONS, parsed.approval)
      ? parsed.approval
      : "all",
    checkIn: isOption(CHECK_IN_FILTER_OPTIONS, parsed.checkIn)
      ? parsed.checkIn
      : "all",
    needsAttention: parsed.needsAttention === true,
  };
};

export const serializeAttendeeFilter = (model: AttendeeFilterModel): string =>
  JSON.stringify(model);

/** Every non-default dimension counts — the badge must not under-report. */
export const activeFilterCount = (model: AttendeeFilterModel): number =>
  (model.guestlistIds.length > 0 ? 1 : 0) +
  (model.approval === "all" ? 0 : 1) +
  (model.checkIn === "all" ? 0 : 1) +
  (model.needsAttention ? 1 : 0);

/** Spoken recap for the filter button's accessibility label. */
export const activeFilterSummary = (
  model: AttendeeFilterModel,
  guestlists: readonly { id: string; name: string }[],
): string | null => {
  const parts: string[] = [];
  if (model.guestlistIds.length > 0) {
    parts.push(
      model.guestlistIds
        .map(
          (id) =>
            guestlists.find((guestlist) => guestlist.id === id)?.name ??
            "Guestlist",
        )
        .join(", "),
    );
  }
  if (model.approval !== "all") {
    parts.push(labelOf(APPROVAL_FILTER_OPTIONS, model.approval));
  }
  if (model.checkIn !== "all") {
    parts.push(labelOf(CHECK_IN_FILTER_OPTIONS, model.checkIn));
  }
  if (model.needsAttention) parts.push("Needs attention");
  return parts.length > 0 ? parts.join(" · ") : null;
};
