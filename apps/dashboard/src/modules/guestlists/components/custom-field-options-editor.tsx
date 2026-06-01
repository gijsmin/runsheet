import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { GripVerticalIcon, PlusIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import {
  createOptionDraft,
  type OptionDraft,
} from "@/modules/guestlists/lib/guestlist-form";

/** Sortable list of SELECT/MULTI_SELECT option drafts used in the custom-field drawer. */
export const CustomFieldOptionsEditor = ({
  options,
  disabled,
  error,
  onChange,
}: {
  options: readonly OptionDraft[];
  disabled: boolean;
  error?: string | undefined;
  onChange: (options: OptionDraft[]) => void;
}) => {
  const t = useTranslation();
  const [activeOptionId, setActiveOptionId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const activeOption = useMemo(
    () => options.find((option) => option.id === activeOptionId) ?? null,
    [activeOptionId, options],
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveOptionId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveOptionId(null);
    const activeIndex = options.findIndex(
      (option) => option.id === String(event.active.id),
    );
    const overIndex = event.over
      ? options.findIndex((option) => option.id === String(event.over?.id))
      : -1;
    if (activeIndex < 0 || overIndex < 0 || activeIndex === overIndex) return;
    onChange(arrayMove([...options], activeIndex, overIndex));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="font-medium text-foreground text-sm">
            {t("guestlists.options.title")}
          </span>
          {error ? (
            <p className="mt-1 text-destructive text-xs">{error}</p>
          ) : null}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() =>
            onChange([
              ...options,
              createOptionDraft(
                "",
                options.map((option) => option.value).filter(Boolean),
              ),
            ])
          }
        >
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          {t("guestlists.actions.addOption")}
        </Button>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragCancel={() => setActiveOptionId(null)}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={options.map((option) => option.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2">
            {options.map((option, index) => (
              <OptionRow
                key={option.id}
                option={option}
                index={index}
                disabled={disabled}
                onLabelChange={(label) =>
                  onChange(
                    options.map((item) =>
                      item.id === option.id ? { ...item, label } : item,
                    ),
                  )
                }
                onRemove={() =>
                  onChange(options.filter((item) => item.id !== option.id))
                }
              />
            ))}
          </div>
        </SortableContext>
        <DragOverlay>
          {activeOption ? (
            <div className="rounded-lg border border-border bg-surface px-3 py-2 shadow-sm">
              {activeOption.label || t("guestlists.options.fallbackLabel")}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <p className="text-text-3 text-xs">
        {t("guestlists.options.renameHelp")}
      </p>
    </div>
  );
};

const OptionRow = ({
  option,
  index,
  disabled,
  onLabelChange,
  onRemove,
}: {
  option: OptionDraft;
  index: number;
  disabled: boolean;
  onLabelChange: (label: string) => void;
  onRemove: () => void;
}) => {
  const t = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: option.id, disabled });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "group grid grid-cols-[24px_minmax(0,1fr)_28px] items-center gap-2 rounded-md border border-border-1 bg-surface px-2 py-1.5",
        isDragging && "relative z-10 shadow-sm",
      )}
    >
      <button
        type="button"
        className="grid size-6 place-items-center rounded text-text-4 opacity-0 transition-opacity hover:bg-muted hover:text-text-2 group-hover:opacity-100 focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        aria-label={t("guestlists.options.dragAria", { position: index + 1 })}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-3.5" aria-hidden="true" />
      </button>
      <Input
        value={option.label}
        disabled={disabled}
        placeholder={t("guestlists.options.placeholder")}
        onChange={(event) => onLabelChange(event.currentTarget.value)}
      />
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        disabled={disabled}
        aria-label={t("guestlists.options.removeAria")}
        onClick={onRemove}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
};
