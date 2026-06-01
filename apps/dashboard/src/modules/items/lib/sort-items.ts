type ItemStatus = "ACTIVE" | "ARCHIVED";

export type ItemLike = {
  id: string;
  name: string;
  sortOrder: number;
  status: ItemStatus;
};

export const sortItemsForDisplay = <T extends ItemLike>(
  items: readonly T[],
): T[] =>
  [...items].sort(
    (left, right) =>
      left.sortOrder - right.sortOrder ||
      left.name.localeCompare(right.name) ||
      left.id.localeCompare(right.id),
  );

export const activeItemIdsAfterMove = <T extends ItemLike>(
  items: readonly T[],
  itemId: string,
  direction: -1 | 1,
): string[] => {
  const active = sortItemsForDisplay(items).filter(
    (item) => item.status === "ACTIVE",
  );
  const index = active.findIndex((item) => item.id === itemId);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= active.length) {
    return active.map((item) => item.id);
  }
  const next = [...active];
  const [moved] = next.splice(index, 1);
  if (!moved) return active.map((item) => item.id);
  next.splice(target, 0, moved);
  return next.map((item) => item.id);
};
