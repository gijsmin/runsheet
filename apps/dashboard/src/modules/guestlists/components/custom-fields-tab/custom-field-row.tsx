import { useSortable } from "@dnd-kit/sortable";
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
import { cn } from "@runsheet/ui/lib/utils";
import {
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  GripVerticalIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
} from "lucide-react";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import {
  customFieldOptionCount,
  fieldTypeLabel,
} from "@/modules/guestlists/lib/custom-field-form";

export const CustomFieldRow = ({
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
  const optionCount = customFieldOptionCount(field);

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
        {optionCount > 0 ? (
          <Badge variant="outline" className="rounded-md font-normal">
            {t("guestlists.customFields.optionsBadge", {
              count: optionCount,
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

export const FieldDragPreview = ({ field }: { field: CustomFieldRecord }) => {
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
