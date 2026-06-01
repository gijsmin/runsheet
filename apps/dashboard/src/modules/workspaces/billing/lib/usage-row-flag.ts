export type UsageRowFlag =
  | "none"
  | "near_limit"
  | "limit_reached"
  | "over_limit";

const NEAR_LIMIT_THRESHOLD = 0.8;

export const usageRowFlag = (
  count: number,
  limit: number | null,
): UsageRowFlag => {
  if (limit === null) return "none";
  if (count > limit) return "over_limit";
  if (limit <= 0) return "none";
  if (count === limit) return "limit_reached";
  if (count / limit >= NEAR_LIMIT_THRESHOLD) return "near_limit";
  return "none";
};
