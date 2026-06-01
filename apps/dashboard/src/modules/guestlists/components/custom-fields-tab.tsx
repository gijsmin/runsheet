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
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@runsheet/ui/components/ui/empty";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  GripVerticalIcon,
  ListPlusIcon,
  MoreHorizontalIcon,
  PlusIcon,
  RotateCcwIcon,
  SparklesIcon,
} from "lucide-react";
import { useId, useMemo, useState } from "react";
import { ButtonLink } from "@/components/routing/button-link";
import type {
  CustomFieldRecord,
  GuestlistRecord,
} from "@/modules/guestlists/api/use-guestlists";
import { fieldTypeLabel } from "@/modules/guestlists/lib/custom-field-form";
import { parseOptionDrafts } from "@/modules/guestlists/lib/guestlist-form";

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
  const showArchivedToggleVisible = hasArchivedFields;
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
          {showArchivedToggleVisible ? (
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
        <div className="flex items-center gap-3 rounded-xl border border-brand/20 bg-brand-soft p-3 text-brand-soft-fg">
          <SparklesIcon className="size-3.5" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-xs">
              {t("guestlists.plan.customFieldsUnavailableTitle")}
            </p>
            <p className="text-or">
              {t("guestlists.plan.customFieldsUnavailableDescription")}
            </p>
          </div>
          <ButtonLink
            to="/$workspaceSlug/settings/billing"
            params={{ workspaceSlug }}
            size="sm"
            variant="outline"
          >
            {t("guestlists.actions.upgrade")}
          </ButtonLink>
        </div>
      ) : null}

      {fields.length === 0 ? (
        <Empty className="min-h-0 gap-2 px-2 py-6">
          <EmptyHeader className="gap-1.5">
            <EmptyMedia variant="icon" className="size-8 [&_svg]:size-4">
              <ListPlusIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle className="text-sm font-medium">
              {hiddenArchivedState
                ? t("guestlists.customFields.hiddenArchivedTitle")
                : t("guestlists.customFields.emptyTitle")}
            </EmptyTitle>
            <EmptyDescription className="max-w-sm text-xs text-text-3">
              {hiddenArchivedState
                ? t("guestlists.customFields.hiddenArchivedDescription")
                : t("guestlists.customFields.emptyDescription")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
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

const CustomFieldRow = ({
  field,
  canManage,
  canSort,
  customFieldsEnabled,
  onEdit,
  onArchive,
  onRestore,
  onMoveUp,
  onMoveDown,
}: {
  field: CustomFieldRecord;
  canManage: boolean;
  canSort: boolean;
  customFieldsEnabled: boolean;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) => {
  const t = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id, disabled: !canSort });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "grid grid-cols-[24px_minmax(0,1fr)_auto_28px] items-center gap-3 rounded-md border border-border-1 bg-surface px-2.5 py-2 transition-colors hover:bg-hover",
        field.status === "ARCHIVED" && "opacity-70",
        isDragging && "relative z-10 shadow-sm",
      )}
    >
      <button
        type="button"
        className="grid size-6 place-items-center rounded text-text-4 hover:bg-muted hover:text-text-2 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={!canSort}
        aria-label={t("guestlists.customFields.dragAria", {
          name: field.label,
        })}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-3.5" aria-hidden="true" />
      </button>
      <button type="button" className="min-w-0 text-left" onClick={onEdit}>
        <span className="truncate font-medium text-foreground text-sm">
          {field.label}
          {field.required ? (
            <span className="ml-1 text-destructive">*</span>
          ) : null}
        </span>
      </button>
      <div className="flex flex-wrap justify-end gap-1.5">
        <Badge variant="outline" className="rounded-md font-normal">
          {fieldTypeLabel(field.type, t)}
        </Badge>
        {field.sticky ? (
          <Badge variant="outline" className="rounded-md font-normal">
            {t("guestlists.customFields.pinnedBadge")}
          </Badge>
        ) : null}
        {field.defaultValue !== null && field.defaultValue !== undefined ? (
          <Badge variant="outline" className="rounded-md font-normal">
            {t("guestlists.customFields.defaultBadge")}
          </Badge>
        ) : null}
        {optionCount(field) > 0 ? (
          <Badge variant="outline" className="rounded-md font-normal">
            {t("guestlists.customFields.optionsBadge", {
              count: optionCount(field),
            })}
          </Badge>
        ) : null}
        {field.status === "ARCHIVED" ? (
          <Badge
            variant="outline"
            className="rounded-md font-normal text-text-3"
          >
            {t("guestlists.customFields.archivedBadge")}
          </Badge>
        ) : null}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={t("guestlists.customFields.actionsAria", {
                name: field.label,
              })}
            />
          }
        >
          <MoreHorizontalIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem disabled={!canSort} onClick={onMoveUp}>
            <ArrowUpIcon aria-hidden="true" />
            {t("guestlists.actions.moveUp")}
            <DropdownMenuShortcut>
              {t("guestlists.actions.moveUpShortcut")}
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canSort} onClick={onMoveDown}>
            <ArrowDownIcon aria-hidden="true" />
            {t("guestlists.actions.moveDown")}
            <DropdownMenuShortcut>
              {t("guestlists.actions.moveDownShortcut")}
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {field.status === "ACTIVE" ? (
            <DropdownMenuItem
              disabled={!canManage || !customFieldsEnabled}
              variant="destructive"
              onClick={onArchive}
            >
              <ArchiveIcon aria-hidden="true" />
              {t("guestlists.actions.archiveField")}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              disabled={!canManage || !customFieldsEnabled}
              onClick={onRestore}
            >
              <RotateCcwIcon aria-hidden="true" />
              {t("guestlists.actions.restoreField")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

const FieldDragPreview = ({ field }: { field: CustomFieldRecord }) => {
  const t = useTranslation();
  return (
    <div className="flex w-96 items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3 shadow-sm">
      <span className="truncate font-semibold text-foreground text-sm">
        {field.label}
      </span>
      <Badge variant="outline" className="rounded-md">
        {fieldTypeLabel(field.type, t)}
      </Badge>
    </div>
  );
};

const optionCount = (field: CustomFieldRecord): number =>
  parseOptionDrafts(field.options).length;

const byId = (field: CustomFieldRecord): string => field.id;
