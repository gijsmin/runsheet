import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslation } from "@runsheet/i18n";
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
import type { CSSProperties } from "react";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemGlyph } from "@/modules/items/components/item-glyph";
import { ItemStatusBadge } from "@/modules/items/components/item-status-badge";

export const ItemListRow = ({
  item,
  selected,
  metadataLine,
  canArchive,
  canRestore,
  canReorder,
  onSelect,
  onArchive,
  onRestore,
  onMoveUp,
  onMoveDown,
}: {
  item: ItemRecord;
  selected: boolean;
  metadataLine: string;
  canArchive: boolean;
  canRestore: boolean;
  canReorder: boolean;
  onSelect: () => void;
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
  } = useSortable({ id: item.id, disabled: !canReorder });
  const color = item.color ?? "#5E6AD2";
  const style: CSSProperties & { "--item-color": string } = {
    transform: CSS.Transform.toString(transform),
    transition,
    "--item-color": color,
    ...(selected
      ? {
          backgroundColor:
            "color-mix(in oklab, var(--primary) 5%, var(--surface-2))",
        }
      : {}),
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "grid grid-cols-[16px_28px_minmax(0,1fr)_auto_28px] items-center gap-2.5 border-border-1 border-b py-2 pr-2.5 pl-1 last:border-b-0",
        "border-l-2 border-l-transparent transition-colors hover:bg-hover",
        selected && "border-l-[var(--item-color)]",
        item.status === "ARCHIVED" && "opacity-70",
        isDragging && "relative z-10 rounded-lg border bg-surface shadow-sm",
      )}
      data-selected={selected ? "true" : "false"}
      data-item-id={item.id}
    >
      <button
        type="button"
        className="grid size-4 place-items-center rounded text-text-4 hover:bg-muted hover:text-text-2 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={!canReorder}
        aria-label={t("items.list.dragAria", { name: item.name })}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-3.5" aria-hidden="true" />
      </button>

      <span
        className="grid size-7 place-items-center rounded-md border"
        style={{
          backgroundColor:
            "color-mix(in oklab, var(--item-color) 12%, var(--surface-2))",
          borderColor:
            "color-mix(in oklab, var(--item-color) 20%, var(--border-2))",
        }}
        aria-hidden="true"
      >
        <ItemGlyph
          icon={item.icon}
          className="size-4 text-[var(--item-color)]"
        />
      </span>

      <button type="button" className="min-w-0 text-left" onClick={onSelect}>
        <span className="block truncate font-medium text-foreground text-sm">
          {item.name}
        </span>
        <span className="block truncate text-text-3 text-xs leading-tight">
          {metadataLine}
        </span>
      </button>

      <ItemStatusBadge status={item.status} />

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className="grid size-7 place-items-center rounded text-text-3 hover:bg-muted hover:text-foreground"
              aria-label={t("items.list.actionsAria", { name: item.name })}
            />
          }
        >
          <MoreHorizontalIcon className="size-3.5" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem disabled={!canReorder} onClick={onMoveUp}>
            <ArrowUpIcon aria-hidden="true" />
            {t("items.actions.moveUp")}
            <DropdownMenuShortcut>⌘↑</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canReorder} onClick={onMoveDown}>
            <ArrowDownIcon aria-hidden="true" />
            {t("items.actions.moveDown")}
            <DropdownMenuShortcut>⌘↓</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {item.status === "ACTIVE" ? (
            <DropdownMenuItem
              disabled={!canArchive}
              variant="destructive"
              onClick={onArchive}
            >
              <ArchiveIcon aria-hidden="true" />
              {t("items.actions.archive")}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled={!canRestore} onClick={onRestore}>
              <RotateCcwIcon aria-hidden="true" />
              {t("items.actions.restore")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
