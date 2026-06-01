import type { useTranslation } from "@runsheet/i18n";

type Translate = ReturnType<typeof useTranslation>;

/** "Today" when the invite is within the last 24 hours; "N days ago" otherwise. */
export const formatRelativeInviteTime = (
  value: string,
  t: Translate,
): string => {
  const timestamp = new Date(value).getTime();
  const diffMs = Date.now() - timestamp;
  const dayMs = 24 * 60 * 60 * 1000;
  if (diffMs < dayMs) return t("members.drawer.relativeToday");
  const days = Math.max(1, Math.floor(diffMs / dayMs));
  return t("members.drawer.relativeDaysAgo", { count: days });
};
