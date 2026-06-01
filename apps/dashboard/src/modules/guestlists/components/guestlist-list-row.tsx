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
import type { CSSProperties } from "react";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import { GuestlistStatusBadge } from "@/modules/guestlists/components/guestlist-status-badge";

type GuestlistListRowProps = {
  guestlist: GuestlistRecord;
  selected: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReorder: boolean;
  onSelect: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
};

export const GuestlistListRow = ({
  guestlist,
  selected,
  canArchive,
  canRestore,
  canReorder,
  onSelect,
  onArchive,
  onRestore,
  onMoveUp,
  onMoveDown,
}: GuestlistListRowProps) => {
  const t = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: guestlist.id, disabled: !canReorder });
  const color = guestlist.color ?? "#5E6AD2";
  const style: CSSProperties & { "--guestlist-color": string } = {
    transform: CSS.Transform.toString(transform),
    transition,
    "--guestlist-color": color,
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
        "grid grid-cols-[24px_4px_minmax(0,1fr)_auto_28px] items-center gap-2.5 border-border-1 border-b py-2 pr-2.5 pl-1 last:border-b-0",
        "transition-colors hover:bg-hover",
        selected && "border-l-2 border-l-[var(--guestlist-color)]",
        guestlist.status === "ARCHIVED" && "opacity-70",
        isDragging && "relative z-10 rounded-lg border bg-surface shadow-sm",
      )}
      data-guestlist-id={guestlist.id}
      data-status={guestlist.status.toLocaleLowerCase()}
    >
      <button
        type="button"
        className={cn(
          "grid size-6 place-items-center rounded text-text-4 hover:bg-muted hover:text-text-2",
          !canReorder && "cursor-not-allowed opacity-50",
        )}
        disabled={!canReorder}
        aria-label={t("guestlists.list.dragAria", { name: guestlist.name })}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-3.5" aria-hidden="true" />
      </button>
      <span
        data-row-color
        className={cn(
          "h-6 rounded-full transition-opacity",
          selected ? "opacity-100" : "opacity-60",
        )}
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <button type="button" className="min-w-0 text-left" onClick={onSelect}>
        <span className="block truncate font-medium text-foreground text-sm leading-tight">
          {guestlist.name}
        </span>
        <span className="block text-text-3 text-or leading-tight">
          {t("guestlists.list.fieldsCount", {
            count: countActiveFields(guestlist),
          })}
        </span>
      </button>
      <div className="flex items-center gap-2">
        <Badge
          variant="outline"
          className="rounded-md font-mono text-or tracking-wide"
        >
          {guestlist.codePrefix}
        </Badge>
        <GuestlistStatusBadge status={guestlist.status} />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={t("guestlists.list.actionsAria", {
                name: guestlist.name,
              })}
            />
          }
        >
          <MoreHorizontalIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem disabled={!canReorder} onClick={onMoveUp}>
            <ArrowUpIcon aria-hidden="true" />
            {t("guestlists.actions.moveUp")}
            <DropdownMenuShortcut>
              {t("guestlists.actions.moveUpShortcut")}
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canReorder} onClick={onMoveDown}>
            <ArrowDownIcon aria-hidden="true" />
            {t("guestlists.actions.moveDown")}
            <DropdownMenuShortcut>
              {t("guestlists.actions.moveDownShortcut")}
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {guestlist.status === "ACTIVE" ? (
            <DropdownMenuItem
              disabled={!canArchive}
              variant="destructive"
              onClick={onArchive}
            >
              <ArchiveIcon aria-hidden="true" />
              {t("guestlists.actions.archive")}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled={!canRestore} onClick={onRestore}>
              <RotateCcwIcon aria-hidden="true" />
              {t("guestlists.actions.restore")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export const GuestlistRowDragPreview = ({
  guestlist,
}: {
  guestlist: GuestlistRecord;
}) => (
  <div className="grid w-80 grid-cols-[4px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-surface p-3 shadow-sm">
    <span
      className="h-8 rounded-full"
      style={{ backgroundColor: guestlist.color ?? "#5E6AD2" }}
      aria-hidden="true"
    />
    <span className="truncate font-semibold text-foreground text-sm">
      {guestlist.name}
    </span>
    <Badge variant="outline" className="rounded-md font-mono text-or">
      {guestlist.codePrefix}
    </Badge>
  </div>
);

const countActiveFields = (guestlist: GuestlistRecord): number =>
  guestlist.customFields.filter((field) => field.status === "ACTIVE").length;
