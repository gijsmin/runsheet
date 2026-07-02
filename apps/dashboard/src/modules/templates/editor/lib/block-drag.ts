export const reorderBlockIdsForDrag = (
  ids: readonly string[],
  activeId: string,
  overId: string | null,
): string[] | null => {
  if (overId === null || activeId === overId) return null;
  const from = ids.indexOf(activeId);
  const to = ids.indexOf(overId);
  if (from === -1 || to === -1) return null;
  const next = ids.slice();
  const [moved] = next.splice(from, 1);
  if (!moved) return null;
  next.splice(to, 0, moved);
  return next;
};
