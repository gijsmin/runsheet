import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { resolveExpandedGroups, toggleExpandedGroup } from "../lib/grouping";
import type { DataTableGrouping } from "../lib/types";

/** Runtime grouping state the generated table consumes for rendering. */
export type DataTableGroupingState = {
  /** Whether grouping is active (config present and enabled). */
  enabled: boolean;
  /** Whether headers expose a toggle / keyboard support / `aria-expanded`. */
  collapsible: boolean;
  /** True when the given group key is currently expanded. */
  isExpanded: (groupKey: string) => boolean;
  /** Toggles a group's expanded state (no-op when not collapsible). */
  toggle: (groupKey: string) => void;
};

/**
 * Manages collapsible group state for a DataTable. Controlled when the grouping
 * config supplies `expanded`; uncontrolled (internal state seeded from
 * `defaultExpanded`, or all-expanded) otherwise. Either way it always calls
 * `onExpandedChange` so a controlled consumer stays in sync. The expanded
 * resolution and toggle math are pure helpers in `lib/grouping.ts`.
 */
export const useDataTableGrouping = <TRow>(
  grouping: DataTableGrouping<TRow> | undefined,
): DataTableGroupingState => {
  const isControlled = grouping?.expanded !== undefined;
  const enabled = grouping?.enabled === true;
  const collapsible = enabled && grouping?.collapsible === true;
  const groupOrder = grouping?.groupOrder ?? [];
  const defaultExpanded = grouping?.defaultExpanded;
  const groupOrderKey = groupOrder.join("\u0000");
  const defaultExpandedKey = defaultExpanded?.join("\u0000") ?? "";
  const hasGrouping = grouping !== undefined;
  const uncontrolledSeed = useMemo(
    () => ({ groupOrder, defaultExpanded }),
    [defaultExpandedKey, groupOrderKey],
  );
  const resolvedUncontrolledSeed = useMemo(
    () => resolveExpandedGroups(uncontrolledSeed),
    [uncontrolledSeed],
  );

  // Uncontrolled seed: resolved once from defaultExpanded / all-expanded. The
  // resolver ignores `expanded` here because the controlled value is read live.
  const [internalExpanded, setInternalExpanded] = useState<Set<string>>(() =>
    grouping
      ? resolveExpandedGroups({
          groupOrder: grouping.groupOrder,
          defaultExpanded: grouping.defaultExpanded,
        })
      : new Set<string>(),
  );
  const previousGroupOrderRef = useRef<Set<string>>(new Set(groupOrder));
  const previousDefaultExpandedKeyRef = useRef(defaultExpandedKey);

  useEffect(() => {
    if (isControlled) {
      previousGroupOrderRef.current = new Set(uncontrolledSeed.groupOrder);
      previousDefaultExpandedKeyRef.current = defaultExpandedKey;
      return;
    }

    if (!hasGrouping) {
      setInternalExpanded(new Set<string>());
      previousGroupOrderRef.current = new Set<string>();
      previousDefaultExpandedKeyRef.current = "";
      return;
    }

    const previousGroupOrder = previousGroupOrderRef.current;
    const defaultChanged =
      previousDefaultExpandedKeyRef.current !== defaultExpandedKey;

    setInternalExpanded((current) => {
      if (defaultChanged) {
        return setsEqual(current, resolvedUncontrolledSeed)
          ? current
          : resolvedUncontrolledSeed;
      }

      const next = new Set<string>();
      for (const key of uncontrolledSeed.groupOrder) {
        if (current.has(key)) {
          next.add(key);
        } else if (
          !previousGroupOrder.has(key) &&
          resolvedUncontrolledSeed.has(key)
        ) {
          next.add(key);
        }
      }
      return setsEqual(current, next) ? current : next;
    });

    previousGroupOrderRef.current = new Set(uncontrolledSeed.groupOrder);
    previousDefaultExpandedKeyRef.current = defaultExpandedKey;
  }, [
    defaultExpandedKey,
    hasGrouping,
    isControlled,
    resolvedUncontrolledSeed,
    uncontrolledSeed,
  ]);

  const expandedSet = useMemo<ReadonlySet<string>>(() => {
    if (!grouping) return new Set<string>();
    if (isControlled) {
      return resolveExpandedGroups({
        groupOrder: grouping.groupOrder,
        expanded: grouping.expanded,
      });
    }
    return internalExpanded;
  }, [grouping, isControlled, internalExpanded]);

  const onExpandedChange = grouping?.onExpandedChange;
  const toggle = useCallback(
    (groupKey: string) => {
      if (!collapsible) return;
      const next = toggleExpandedGroup(expandedSet, groupKey);
      if (!isControlled) setInternalExpanded(new Set(next));
      onExpandedChange?.(next);
    },
    [collapsible, expandedSet, isControlled, onExpandedChange],
  );

  const isExpanded = useCallback(
    (groupKey: string) => (collapsible ? expandedSet.has(groupKey) : true),
    [collapsible, expandedSet],
  );

  return useMemo(
    () => ({ enabled, collapsible, isExpanded, toggle }),
    [enabled, collapsible, isExpanded, toggle],
  );
};

const setsEqual = (left: ReadonlySet<string>, right: ReadonlySet<string>) => {
  if (left.size !== right.size) return false;
  for (const value of left) {
    if (!right.has(value)) return false;
  }
  return true;
};
