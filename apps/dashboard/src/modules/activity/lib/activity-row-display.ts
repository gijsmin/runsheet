import type {
  ActivityDensity,
  ActivityDetailItem,
  FormattedActivityRow,
} from "@/modules/activity/lib/activity-model";

// Dashboard locale selection is not exposed yet, so activity timestamps follow
// the current English-only dashboard behavior.
const COMPACT_ACTIVITY_TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const ACTIVITY_TIMESTAMP_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export const activityDetailKey = (
  detail: ActivityDetailItem,
  index: number,
): string => `${detail.kind}:${index}:${activityDetailLabel(detail)}`;

export const activityIconToneClassName = (
  tone: FormattedActivityRow["tone"],
): string => {
  switch (tone) {
    case "green":
      return "bg-status-green-soft text-status-green-fg";
    case "red":
      return "bg-status-red-soft text-status-red-fg";
    case "purple":
      return "bg-status-purple-soft text-status-purple-fg";
    case "gray":
      return "bg-surface-3 text-text-3";
    case "blue":
      return "bg-primary/10 text-primary";
  }
};

export type ActivityRowDensityClasses = {
  /** Article grid template + gap + padding (border classes stay on the row). */
  row: string;
  /** Icon badge box (size + radius). */
  iconBadge: string;
  /** Icon glyph size. */
  iconSvg: string;
  /** Title text size + leading. */
  title: string;
};

const ACTIVITY_DENSITY_CLASSES: Record<
  ActivityDensity,
  ActivityRowDensityClasses
> = {
  // Workspace feed — unchanged from the original ActivityRow layout.
  default: {
    row: "grid grid-cols-[30px_minmax(0,1fr)] gap-2.5 px-4 py-3 md:grid-cols-[30px_minmax(0,1fr)_auto]",
    iconBadge: "size-7 rounded-lg",
    iconSvg: "[&_svg]:size-4",
    title: "text-settings-subtitle leading-5",
  },
  // Already-scoped feed (e.g. attendee history) — medium density.
  scoped: {
    row: "grid grid-cols-[26px_minmax(0,1fr)] gap-2.5 px-4 py-2.5 md:grid-cols-[26px_minmax(0,1fr)_auto]",
    iconBadge: "size-6 rounded-md",
    iconSvg: "[&_svg]:size-3.5",
    title: "text-settings-subtitle leading-5",
  },
  // Card-sized summary (e.g. Overview "Latest history") — aligns with the
  // sidebar note card density (`grid-cols-[22px_…] px-3.5`).
  compact: {
    row: "grid grid-cols-[22px_minmax(0,1fr)] gap-2.5 px-3.5 py-2",
    iconBadge: "size-5 rounded-md",
    iconSvg: "[&_svg]:size-3",
    title: "text-xs",
  },
};

export const activityDensityClasses = (
  density: ActivityDensity,
): ActivityRowDensityClasses => ACTIVITY_DENSITY_CLASSES[density];

/**
 * Whether a density hides the per-row attendee/event context chips by default.
 * Scoped + compact feeds already sit inside one entity, so the chips would just
 * repeat the same context; callers can still force a chip on with an explicit
 * `hide*={false}`.
 */
export const activityDensityHidesContext = (
  density: ActivityDensity,
): boolean => density !== "default";

export const formatActivityTimestamp = (
  value: string,
  compact: boolean,
): string => {
  const date = new Date(value);
  return compact
    ? COMPACT_ACTIVITY_TIME_FORMAT.format(date)
    : ACTIVITY_TIMESTAMP_FORMAT.format(date);
};

const activityDetailLabel = (detail: ActivityDetailItem): string => {
  if (detail.kind === "transition") return `${detail.from}:${detail.to}`;
  return detail.label;
};
