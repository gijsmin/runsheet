import type { StatusFilterValue } from "./attendee-presentation";

/**
 * Attendee list filters. `status` rides the visible chip rail; `guestlistId`
 * and `pendingSyncOnly` live in the filter sheet and drive the filter-button
 * badge + summary chips. Search is transient and not part of this model.
 */
export type AttendeeFilterModel = {
  status: StatusFilterValue;
  guestlistId: string | null;
  pendingSyncOnly: boolean;
};

export const DEFAULT_ATTENDEE_FILTER: AttendeeFilterModel = {
  status: "all",
  guestlistId: null,
  pendingSyncOnly: false,
};

const isStatusFilter = (value: unknown): value is StatusFilterValue =>
  value === "all" ||
  value === "APPROVED" ||
  value === "PENDING" ||
  value === "DECLINED" ||
  value === "checked-in";

/** Safe parse of the persisted model — any malformed field falls to default. */
export const parseAttendeeFilter = (
  raw: string | null,
): AttendeeFilterModel => {
  if (!raw) return DEFAULT_ATTENDEE_FILTER;
  try {
    const parsed = JSON.parse(raw) as Partial<AttendeeFilterModel>;
    return {
      status: isStatusFilter(parsed.status)
        ? parsed.status
        : DEFAULT_ATTENDEE_FILTER.status,
      guestlistId:
        typeof parsed.guestlistId === "string" ? parsed.guestlistId : null,
      pendingSyncOnly: parsed.pendingSyncOnly === true,
    };
  } catch {
    return DEFAULT_ATTENDEE_FILTER;
  }
};

export const serializeAttendeeFilter = (model: AttendeeFilterModel): string =>
  JSON.stringify(model);

/** Count of active sheet filters (guestlist + pending-sync) for the badge. */
export const activeFilterCount = (model: AttendeeFilterModel): number =>
  (model.guestlistId ? 1 : 0) + (model.pendingSyncOnly ? 1 : 0);

export type FilterChip = { key: "guestlist" | "pendingSync"; label: string };

/** Removable summary chips for the active sheet filters. */
export const activeFilterChips = (
  model: AttendeeFilterModel,
  guestlists: readonly { id: string; name: string }[],
): readonly FilterChip[] => {
  const chips: FilterChip[] = [];
  if (model.guestlistId) {
    const name =
      guestlists.find((guestlist) => guestlist.id === model.guestlistId)
        ?.name ?? "Guestlist";
    chips.push({ key: "guestlist", label: name });
  }
  if (model.pendingSyncOnly) {
    chips.push({ key: "pendingSync", label: "Needs sync" });
  }
  return chips;
};
