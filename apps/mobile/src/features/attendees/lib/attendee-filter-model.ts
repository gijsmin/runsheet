import type { AttendeeStatusValue } from "../attendee.types";

export type StatusFilterValue = "all" | AttendeeStatusValue;
export type CheckInFilterValue = "all" | "checked-in" | "not-checked-in";
export type DeliveryFilterValue = "all" | "savedOnDevice" | "needsAttention";

/**
 * Every attendee-list filter, all of them owned by the filter sheet. Search is
 * transient and deliberately not part of this model — it is never persisted.
 */
export type AttendeeFilterModel = {
  status: StatusFilterValue;
  checkIn: CheckInFilterValue;
  guestlistId: string | null;
  delivery: DeliveryFilterValue;
};

export const DEFAULT_ATTENDEE_FILTER: AttendeeFilterModel = {
  status: "all",
  checkIn: "all",
  guestlistId: null,
  delivery: "all",
};

export type FilterOption<T> = { value: T; label: string };

export const STATUS_FILTER_OPTIONS: readonly FilterOption<StatusFilterValue>[] =
  [
    { value: "all", label: "All" },
    { value: "APPROVED", label: "Approved" },
    { value: "PENDING", label: "Awaiting approval" },
    { value: "DECLINED", label: "Declined" },
  ];

export const CHECK_IN_FILTER_OPTIONS: readonly FilterOption<CheckInFilterValue>[] =
  [
    { value: "all", label: "All" },
    { value: "checked-in", label: "Checked in" },
    { value: "not-checked-in", label: "Not checked in" },
  ];

export const DELIVERY_FILTER_OPTIONS: readonly FilterOption<DeliveryFilterValue>[] =
  [
    { value: "all", label: "All" },
    { value: "savedOnDevice", label: "Saved on this device" },
    { value: "needsAttention", label: "Needs attention" },
  ];

const labelOf = <T>(options: readonly FilterOption<T>[], value: T): string =>
  options.find((option) => option.value === value)?.label ?? "";

const isOption = <T>(
  options: readonly FilterOption<T>[],
  value: unknown,
): value is T => options.some((option) => option.value === value);

/**
 * Safe parse of the persisted model. Filters live per event and survive a
 * relaunch, so an app upgrading mid-shift has to carry an old selection across
 * rather than silently widening the list: the legacy `status: "checked-in"`
 * and `pendingSyncOnly` fields map onto their own dimensions.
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

  const legacyCheckedIn = parsed.status === "checked-in";
  return {
    status:
      !legacyCheckedIn && isOption(STATUS_FILTER_OPTIONS, parsed.status)
        ? parsed.status
        : "all",
    checkIn: legacyCheckedIn
      ? "checked-in"
      : isOption(CHECK_IN_FILTER_OPTIONS, parsed.checkIn)
        ? parsed.checkIn
        : "all",
    guestlistId:
      typeof parsed.guestlistId === "string" ? parsed.guestlistId : null,
    delivery:
      parsed.pendingSyncOnly === true
        ? "savedOnDevice"
        : isOption(DELIVERY_FILTER_OPTIONS, parsed.delivery)
          ? parsed.delivery
          : "all",
  };
};

export const serializeAttendeeFilter = (model: AttendeeFilterModel): string =>
  JSON.stringify(model);

/** Every non-default dimension counts — the badge must not under-report. */
export const activeFilterCount = (model: AttendeeFilterModel): number =>
  (model.status === "all" ? 0 : 1) +
  (model.checkIn === "all" ? 0 : 1) +
  (model.guestlistId ? 1 : 0) +
  (model.delivery === "all" ? 0 : 1);

/**
 * One-line recap under the search field ("Approved · Guests"), cleared as a
 * whole. Never a second scrolling row of chips.
 */
export const activeFilterSummary = (
  model: AttendeeFilterModel,
  guestlists: readonly { id: string; name: string }[],
): string | null => {
  const parts: string[] = [];
  if (model.status !== "all") {
    parts.push(labelOf(STATUS_FILTER_OPTIONS, model.status));
  }
  if (model.checkIn !== "all") {
    parts.push(labelOf(CHECK_IN_FILTER_OPTIONS, model.checkIn));
  }
  if (model.guestlistId) {
    parts.push(
      guestlists.find((guestlist) => guestlist.id === model.guestlistId)
        ?.name ?? "Guestlist",
    );
  }
  if (model.delivery !== "all") {
    parts.push(labelOf(DELIVERY_FILTER_OPTIONS, model.delivery));
  }
  return parts.length > 0 ? parts.join(" · ") : null;
};
