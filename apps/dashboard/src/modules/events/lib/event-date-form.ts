import type { TranslationKey } from "@runsheet/i18n";
import type { AppError } from "@/lib/app-error";
import type { EventDateDraft } from "@/modules/events/lib/event-date-draft";

type SortableEventDate = {
  startsAt: string;
  name?: string | null | undefined;
};

/** Sorts event dates by `(starts_at, name)` per `docs/domains/events.md`. */
export const sortEventDates = <T extends SortableEventDate>(
  dates: readonly T[],
): T[] =>
  [...dates].sort((a, b) => {
    const startDelta = a.startsAt.localeCompare(b.startsAt);
    if (startDelta !== 0) return startDelta;
    return (a.name ?? "").localeCompare(b.name ?? "");
  });

/** Returns a `YYYY-MM-DDTHH:mm` value (local wall-clock) for a datetime-local input. */
export const toDateTimeLocalValue = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** Converts a datetime-local value to an ISO instant, or null when blank/invalid. */
export const fromDateTimeLocalValue = (value: string): string | null => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
};

/** Client-side UX guard: the end instant must be strictly after the start instant. */
export const isEndAfterStart = (
  startValue: string,
  endValue: string,
): boolean => {
  const start = new Date(startValue).getTime();
  const end = new Date(endValue).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return end > start;
};

/** Per-row content validation for the inline date editor. */
export type EventDateRowValidation =
  | { kind: "ok" }
  | { kind: "missing-start" }
  | { kind: "missing-end" }
  | { kind: "end-le-start" }
  | { kind: "overlap"; withName: string | null };

/** Half-open `[start, end)` intersection — rows that touch at one instant do not overlap. */
const intervalsOverlap = (
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean => aStart < bEnd && bStart < aEnd;

/**
 * Validates one row against the others. Returns the first blocking error, else
 * the first overlap warning (a row ignores itself and any not-yet-valid row), per
 * `docs/domains/events.md` §"Event Date Record". Server stays authoritative.
 */
export const validateEventDateRow = (
  row: EventDateDraft,
  rows: readonly EventDateDraft[],
): EventDateRowValidation => {
  if (!row.startsAt) return { kind: "missing-start" };
  if (!row.endsAt) return { kind: "missing-end" };
  const start = row.startsAt.getTime();
  const end = row.endsAt.getTime();
  if (end <= start) return { kind: "end-le-start" };

  for (const other of rows) {
    if (other.id === row.id || !other.startsAt || !other.endsAt) continue;
    const otherStart = other.startsAt.getTime();
    const otherEnd = other.endsAt.getTime();
    if (otherEnd <= otherStart) continue;
    if (intervalsOverlap(start, end, otherStart, otherEnd)) {
      return { kind: "overlap", withName: other.name };
    }
  }
  return { kind: "ok" };
};

/** A verbatim content copy of a row, minus its identity (a fresh draft). */
export const duplicateEventDateRow = (
  row: EventDateDraft,
): Pick<EventDateDraft, "name" | "isShowDay" | "startsAt" | "endsAt"> => ({
  name: row.name,
  isShowDay: row.isShowDay,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
});

/** Card-level banner tone derived from row validations; error outranks warning. */
export const getCardBannerState = (
  validations: readonly EventDateRowValidation[],
): "error" | "warning" | null => {
  let warning = false;
  for (const validation of validations) {
    if (
      validation.kind === "missing-start" ||
      validation.kind === "missing-end" ||
      validation.kind === "end-le-start"
    ) {
      return "error";
    }
    if (validation.kind === "overlap") warning = true;
  }
  return warning ? "warning" : null;
};

/**
 * Maps a backend event-date `INVALID_INPUT` error to friendly copy. The backend
 * stays authoritative; this only chooses which message to surface inline.
 */
export const mapEventDateError = (
  error: AppError | null | undefined,
): TranslationKey => {
  const message = error?.message?.toLowerCase() ?? "";
  if (message.includes("overlap")) {
    return "events.settings.general.errors.dateOverlap";
  }
  if (message.includes("at least one")) {
    return "events.settings.general.errors.lastDate";
  }
  if (
    error?.path?.includes("endsAt") ||
    message.includes("after startsat") ||
    message.includes("endsat must be after")
  ) {
    return "events.settings.general.errors.dateEndsBeforeStart";
  }
  if (error?.code === "INVALID_INPUT") {
    return "events.settings.general.errors.dateInvalid";
  }
  return "events.settings.general.errors.unknown";
};
