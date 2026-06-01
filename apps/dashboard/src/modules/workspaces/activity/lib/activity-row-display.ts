import type {
  ActivityDetailItem,
  FormattedActivityRow,
} from "@/modules/workspaces/activity/lib/activity-model";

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
