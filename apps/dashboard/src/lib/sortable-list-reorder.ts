import {
  type DragEndEvent,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { startTransition, useOptimistic, useState } from "react";

type GetReorderedIdsInput<TItem> = {
  items: readonly TItem[];
  activeId: string;
  overId: string | null;
  getId: (item: TItem) => string;
};

export const getReorderedIds = <TItem>({
  items,
  activeId,
  overId,
  getId,
}: GetReorderedIdsInput<TItem>): string[] | null => {
  if (!overId || activeId === overId) return null;

  const activeIndex = items.findIndex((item) => getId(item) === activeId);
  const overIndex = items.findIndex((item) => getId(item) === overId);
  if (activeIndex < 0 || overIndex < 0) return null;

  return arrayMove([...items], activeIndex, overIndex).map(getId);
};

/**
 * Reorders `list` so the entries whose id appears in `orderedIds` follow that
 * sequence, leaving every other entry in its original position. Used to apply an
 * optimistic active-item order on top of a rendered list that may also contain
 * non-reorderable (e.g. archived) rows.
 */
export const applyOrderedIds = <TItem>(
  list: readonly TItem[],
  orderedIds: readonly string[],
  getId: (item: TItem) => string,
): TItem[] => {
  // ponytail: O(n·m) Set lookups; lists are per-event small.
  const orderedSet = new Set(orderedIds);
  const byId = new Map(list.map((item) => [getId(item), item] as const));
  // Reorderable rows (those present in `orderedIds`) are placed in that order;
  // any orderedId missing from `list` is skipped. Non-reorderable rows keep
  // their slot.
  const queue = orderedIds
    .map((id) => byId.get(id))
    .filter((item): item is TItem => item !== undefined);
  let cursor = 0;
  return list.map((item) =>
    orderedSet.has(getId(item)) ? (queue[cursor++] ?? item) : item,
  );
};

type UseSortableListReorderInput<TItem> = {
  allItems: readonly TItem[];
  reorderableItems: readonly TItem[];
  getId: (item: TItem) => string;
  /**
   * Persists the new id order. Its return is awaited inside the optimistic
   * transition (typed `unknown` so a promise is awaited but a `void` handler
   * settles at once), so the optimistic order reverts when the mutation fails —
   * the caller catches the error, surfaces its toast, and leaves the query data
   * unchanged, so nothing rebases the optimistic order.
   */
  onReorder: (itemIds: string[]) => unknown;
};

export const useSortableListReorder = <TItem>({
  allItems,
  reorderableItems,
  getId,
  onReorder,
}: UseSortableListReorderInput<TItem>) => {
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  // Optimistic active-item order. Base is the server order; a reorder applies
  // the new sequence immediately and reverts if the awaited mutation settles
  // without the query data catching up.
  const [optimisticIds, setOptimisticIds] = useOptimistic(
    reorderableItems.map(getId),
  );
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const activeDragItem =
    activeDragId === null
      ? null
      : (allItems.find((item) => getId(item) === activeDragId) ?? null);

  const commitReorder = (nextIds: string[]) => {
    startTransition(async () => {
      setOptimisticIds(nextIds);
      await onReorder(nextIds);
    });
  };

  const onDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const onDragCancel = () => setActiveDragId(null);

  const onDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const nextIds = getReorderedIds({
      items: reorderableItems,
      activeId: String(event.active.id),
      overId: event.over ? String(event.over.id) : null,
      getId,
    });
    if (nextIds) commitReorder(nextIds);
  };

  const move = (itemId: string, direction: -1 | 1) => {
    const index = reorderableItems.findIndex((item) => getId(item) === itemId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= reorderableItems.length) return;
    commitReorder(arrayMove([...reorderableItems], index, target).map(getId));
  };

  /** Applies the optimistic active-item order to a rendered list. */
  const orderItems = (list: readonly TItem[]): TItem[] =>
    applyOrderedIds(list, optimisticIds, getId);

  return {
    sensors,
    activeDragItem,
    onDragStart,
    onDragCancel,
    onDragEnd,
    move,
    orderItems,
  };
};
