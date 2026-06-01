import {
  type DragEndEvent,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useState } from "react";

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

type UseSortableListReorderInput<TItem> = {
  allItems: readonly TItem[];
  reorderableItems: readonly TItem[];
  getId: (item: TItem) => string;
  onReorder: (itemIds: string[]) => void;
};

export const useSortableListReorder = <TItem>({
  allItems,
  reorderableItems,
  getId,
  onReorder,
}: UseSortableListReorderInput<TItem>) => {
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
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
    if (nextIds) onReorder(nextIds);
  };

  const move = (itemId: string, direction: -1 | 1) => {
    const index = reorderableItems.findIndex((item) => getId(item) === itemId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= reorderableItems.length) return;
    onReorder(arrayMove([...reorderableItems], index, target).map(getId));
  };

  return {
    sensors,
    activeDragItem,
    onDragStart,
    onDragCancel,
    onDragEnd,
    move,
  };
};
