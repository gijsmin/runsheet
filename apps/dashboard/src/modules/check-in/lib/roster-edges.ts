/**
 * Drops roster edges whose attendee (`node.id`) was already seen, preserving
 * first-seen order. The queue keys rows on `node.id`, so a duplicate id in a
 * server page would render duplicate React keys and silently drop or misrender a
 * row — deduping every page (not just appended ones) keeps the queue's identity
 * invariant regardless of what the roster query returns.
 */
export const dedupeRosterEdges = <T extends { node: { id: string } }>(
  edges: readonly T[],
): T[] => {
  const seen = new Set<string>();
  return edges.filter((edge) => {
    if (seen.has(edge.node.id)) return false;
    seen.add(edge.node.id);
    return true;
  });
};
