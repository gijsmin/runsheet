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
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { PlusIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import type {
  CustomFieldRecord,
  GuestlistRecord,
} from "@/modules/guestlists/api/use-guestlists";
import {
  CustomFieldRow,
  FieldDragPreview,
} from "@/modules/guestlists/components/custom-fields-tab/custom-field-row";
import { CustomFieldsEmptyState } from "@/modules/guestlists/components/custom-fields-tab/custom-fields-empty-state";
import { CustomFieldsUpgradeBanner } from "@/modules/guestlists/components/custom-fields-tab/custom-fields-upgrade-banner";

type CustomFieldsTabProps = {
  guestlist: GuestlistRecord;
  canRead: boolean;
  canManage: boolean;
  customFieldsEnabled: boolean;
  workspaceSlug: string;
  showArchived: boolean;
  onShowArchivedChange: (checked: boolean) => void;
  onAddField: () => void;
  onEditField: (field: CustomFieldRecord) => void;
  onArchiveField: (fieldId: string) => void;
  onRestoreField: (fieldId: string) => void;
  onReorderFields: (fieldIds: string[]) => void;
};

/** Custom fields tab with sortable rows and feature/read-only states. */
export const CustomFieldsTab = ({
  guestlist,
  canRead,
  canManage,
  customFieldsEnabled,
  workspaceSlug,
  showArchived,
  onShowArchivedChange,
  onAddField,
  onEditField,
  onArchiveField,
  onRestoreField,
  onReorderFields,
}: CustomFieldsTabProps) => {
  const t = useTranslation();
  const showArchivedId = useId();
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const fields = useMemo(
    () =>
      [...guestlist.customFields]
        .filter((field) => showArchived || field.status === "ACTIVE")
        .sort((left, right) => left.sortOrder - right.sortOrder),
    [guestlist.customFields, showArchived],
  );
  const activeFields = useMemo(
    () =>
      [...guestlist.customFields]
        .filter((field) => field.status === "ACTIVE")
        .sort((left, right) => left.sortOrder - right.sortOrder),
    [guestlist.customFields],
  );
  const archivedCount = guestlist.customFields.filter(
    (field) => field.status === "ARCHIVED",
  ).length;
  const activeDragField =
    activeDragId === null
      ? null
      : (guestlist.customFields.find((field) => field.id === activeDragId) ??
        null);
  const sortingEnabled =
    canManage && customFieldsEnabled && guestlist.status === "ACTIVE";

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId || activeId === overId) return;
    const activeIndex = activeFields.findIndex(
      (field) => field.id === activeId,
    );
    const overIndex = activeFields.findIndex((field) => field.id === overId);
    if (activeIndex < 0 || overIndex < 0) return;
    onReorderFields(arrayMove(activeFields, activeIndex, overIndex).map(byId));
  };

  const handleMove = (fieldId: string, direction: -1 | 1) => {
    const index = activeFields.findIndex((field) => field.id === fieldId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= activeFields.length) return;
    onReorderFields(arrayMove(activeFields, index, target).map(byId));
  };

  if (!canRead) {
    return (
      <div className="p-5 text-text-3 text-xs">
        {t("guestlists.customFields.noAccess")}
      </div>
    );
  }

  const hasArchivedFields = archivedCount > 0;
  const hiddenArchivedState = hasArchivedFields && !showArchived;

  return (
    <div className="flex min-h-full flex-col gap-4 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground text-sm">
            {t("guestlists.customFields.title")}
          </h3>
          <p className="mt-1 max-w-xl text-text-3 text-xs">
            {t("guestlists.customFields.description")}
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 sm:shrink-0">
          {hasArchivedFields ? (
            <label
              htmlFor={showArchivedId}
              className="inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-md px-1.5 text-text-2 text-xs"
            >
              <Switch
                id={showArchivedId}
                size="sm"
                checked={showArchived}
                onCheckedChange={onShowArchivedChange}
              />
              {t("guestlists.customFields.showArchived")}
            </label>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!canManage || !customFieldsEnabled}
            onClick={onAddField}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("guestlists.actions.addField")}
          </Button>
        </div>
      </div>

      {!customFieldsEnabled ? (
        <CustomFieldsUpgradeBanner workspaceSlug={workspaceSlug} />
      ) : null}

      {fields.length === 0 ? (
        <CustomFieldsEmptyState hiddenArchivedState={hiddenArchivedState} />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragCancel={() => setActiveDragId(null)}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={fields.map(byId)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {fields.map((field) => (
                <CustomFieldRow
                  key={field.id}
                  field={field}
                  canManage={canManage}
                  canSort={sortingEnabled && field.status === "ACTIVE"}
                  customFieldsEnabled={customFieldsEnabled}
                  onEdit={() => onEditField(field)}
                  onArchive={() => onArchiveField(field.id)}
                  onRestore={() => onRestoreField(field.id)}
                  onMoveUp={() => handleMove(field.id, -1)}
                  onMoveDown={() => handleMove(field.id, 1)}
                />
              ))}
            </div>
          </SortableContext>
          <DragOverlay>
            {activeDragField ? (
              <FieldDragPreview field={activeDragField} />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
};

const byId = (field: CustomFieldRecord): string => field.id;
