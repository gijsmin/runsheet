import { useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import { MoreHorizontalIcon } from "lucide-react";
import type { CSSProperties } from "react";
import type { AttendeeAssignedItem } from "@/modules/attendees/lib/attendee-detail-records";
import { ItemGlyph } from "@/modules/items/components/item-glyph";

export type SupportedAssignedItemStatus = Extract<
  AttendeeAssignedItem["status"],
  "PENDING" | "APPROVED" | "DECLINED"
>;

export type SupportedAttendeeAssignedItem = AttendeeAssignedItem & {
  status: SupportedAssignedItemStatus;
};

/**
 * A display row for an assigned-item group. Glyph + quantity/name + optional
 * date line + status badge, plus a remove affordance when the viewer can
 * assign. `0029` is assign/remove/status display only — no issuing, download,
 * check-in, or order actions.
 */
export const AttendeeAssignedItemRow = ({
  assignedItem,
  quantity = 1,
  dateLabel,
  canRemove,
  removing,
  onRemove,
}: {
  assignedItem: SupportedAttendeeAssignedItem;
  quantity?: number | undefined;
  dateLabel: string | null;
  canRemove: boolean;
  removing: boolean;
  onRemove: () => void;
}) => {
  const t = useTranslation();
  const color = assignedItem.item.color ?? "#5E6AD2";
  const statusTone = ASSIGNED_ITEM_STATUS_TONE[assignedItem.status];
  const statusLabel = t(ASSIGNED_ITEM_STATUS_LABEL[assignedItem.status]);
  const itemLabel =
    quantity > 1
      ? t("attendees.items.quantityName", {
          quantity,
          name: assignedItem.item.name,
        })
      : assignedItem.item.name;
  const style: CSSProperties & { "--item-color": string } = {
    "--item-color": color,
  };

  return (
    <div
      style={style}
      className={cn(
        "grid grid-cols-[26px_minmax(0,1fr)_auto_24px] items-center gap-2.5 border-border-1 border-b px-3.5 py-2.5 last:border-b-0",
        removing && "opacity-60",
      )}
      data-assigned-item-id={assignedItem.id}
    >
      <span
        className="grid size-[26px] place-items-center rounded-md border"
        style={{
          backgroundColor:
            "color-mix(in oklab, var(--item-color) 12%, var(--surface-2))",
          borderColor:
            "color-mix(in oklab, var(--item-color) 20%, var(--border-2))",
        }}
        aria-hidden="true"
      >
        <ItemGlyph
          icon={assignedItem.item.icon}
          className="size-4 text-[var(--item-color)]"
        />
      </span>

      <div className="min-w-0">
        <span className="block truncate font-medium text-foreground text-sm">
          {itemLabel}
        </span>
        {dateLabel ? (
          <span className="block truncate text-text-3 text-xs leading-tight">
            {dateLabel}
          </span>
        ) : null}
      </div>

      <StatusBadge tone={statusTone} label={statusLabel} />

      {canRemove ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6 text-text-3 hover:text-foreground"
                disabled={removing}
                aria-label={t("attendees.items.removeAria", {
                  name: assignedItem.item.name,
                })}
              />
            }
          >
            <MoreHorizontalIcon className="size-4" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              variant="destructive"
              disabled={removing}
              onClick={onRemove}
            >
              {t("attendees.items.remove")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span aria-hidden="true" />
      )}
    </div>
  );
};

const ASSIGNED_ITEM_STATUS_TONE: Record<
  SupportedAssignedItemStatus,
  StatusBadgeTone
> = {
  PENDING: "warning",
  APPROVED: "success",
  DECLINED: "danger",
};

const ASSIGNED_ITEM_STATUS_LABEL: Record<
  SupportedAssignedItemStatus,
  | "attendees.items.statusPending"
  | "attendees.items.statusApproved"
  | "attendees.items.statusDeclined"
> = {
  PENDING: "attendees.items.statusPending",
  APPROVED: "attendees.items.statusApproved",
  DECLINED: "attendees.items.statusDeclined",
};
