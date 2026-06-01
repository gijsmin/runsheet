export type UsageProgress =
  | { kind: "unlimited" }
  | { kind: "percentage"; value: number };

export const usageProgressPercentage = (
  count: number,
  limit: number | null,
): UsageProgress => {
  if (limit === null) return { kind: "unlimited" };
  if (limit <= 0) return { kind: "percentage", value: 0 };
  const ratio = count / limit;
  const clamped = Math.min(1, Math.max(0, ratio));
  return { kind: "percentage", value: Math.round(clamped * 100) };
};
