import type { TranslationKey } from "@runsheet/i18n";

/**
 * Quick-add chip palette for event dates. The chip is UI copy that pre-fills a
 * row's `name` (snapshotted free text) and, for `show-day`, sets `isShowDay`.
 * There is no `kind` enum on event dates — `isShowDay` stays the only typed flag.
 */
export type EventDateChipKind =
  | "show-day"
  | "load-in"
  | "load-out"
  | "rehearsal"
  | "other";

export type ChipRowDefaults = {
  /** Translation key for the pre-filled name, or null (placeholder shows). */
  nameKey: TranslationKey | null;
  isShowDay: boolean;
};

export const EVENT_DATE_CHIP_KINDS: readonly EventDateChipKind[] = [
  "show-day",
  "load-in",
  "load-out",
  "rehearsal",
  "other",
];

/** Quick-add button labels (every kind has one; `other` still labels its button). */
export const EVENT_DATE_CHIP_LABEL_KEYS: Record<
  EventDateChipKind,
  TranslationKey
> = {
  "show-day": "events.dates.quickAdd.showDay",
  "load-in": "events.dates.quickAdd.loadIn",
  "load-out": "events.dates.quickAdd.loadOut",
  rehearsal: "events.dates.quickAdd.rehearsal",
  other: "events.dates.quickAdd.other",
};

const CHIP_DEFAULTS: Record<EventDateChipKind, ChipRowDefaults> = {
  "show-day": { nameKey: "events.dates.quickAdd.showDay", isShowDay: true },
  "load-in": { nameKey: "events.dates.quickAdd.loadIn", isShowDay: false },
  "load-out": { nameKey: "events.dates.quickAdd.loadOut", isShowDay: false },
  rehearsal: { nameKey: "events.dates.quickAdd.rehearsal", isShowDay: false },
  other: { nameKey: null, isShowDay: false },
};

/** Row defaults for a quick-add chip; unknown kinds fall back to `other`. */
export const getChipRowDefaults = (kind: EventDateChipKind): ChipRowDefaults =>
  CHIP_DEFAULTS[kind] ?? CHIP_DEFAULTS.other;
