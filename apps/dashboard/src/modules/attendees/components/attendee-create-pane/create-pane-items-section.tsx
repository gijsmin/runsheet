import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { MoreHorizontalIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import { AssignItemDialog } from "@/modules/attendees/components/assigned-items/assign-item-dialog";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import { specToStagedItem } from "@/modules/attendees/components/attendee-create-pane/staged";
import type { StagedAssignedItem } from "@/modules/attendees/components/attendee-create-pane/types";
import { AttendeeSectionEmpty } from "@/modules/attendees/components/attendee-section-empty";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Staged assigned-items section. Mirrors the detail pane's compact item rows
 * (glyph · "qty× name" · "category · scope · status" · pill · overflow) but the
 * rows live in client state until the attendee is created. "+ Add item" reuses
 * the existing `AssignItemDialog`; each chosen spec stages as review-first.
 */
export const CreatePaneItemsSection = ({
  items,
  eligibleItems,
  attendeeName,
  canAdd,
  disabled,
  onAddItems,
  onRemoveItem,
}: {
  items: readonly StagedAssignedItem[];
  eligibleItems: readonly AssignableItemOption[];
  attendeeName: string;
  canAdd: boolean;
  disabled: boolean;
  onAddItems: (staged: StagedAssignedItem[]) => void;
  onRemoveItem: (tempId: string) => void;
}) => {
  const t = useTranslation();
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!canAdd && items.length === 0) return null;

  const addButton = canAdd ? (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={disabled}
      className="h-6 gap-1 px-2 text-brand text-xs hover:text-brand-hover"
      onClick={() => setDialogOpen(true)}
    >
      <PlusIcon className="size-3" aria-hidden="true" />
      {t("attendees.create.addItem")}
    </Button>
  ) : undefined;

  return (
    <DrawerSection
      title={t("attendees.create.itemsTitle")}
      action={items.length > 0 ? addButton : undefined}
    >
      {items.length === 0 ? (
        <AttendeeSectionEmpty
          label={t("attendees.items.emptyTitle")}
          action={addButton}
        />
      ) : (
        <ul className="overflow-hidden rounded-[10px] border border-border-2 bg-surface">
          {items.map((item) => (
            <li
              key={item.tempId}
              className="flex items-center gap-3 border-border-1 border-b px-4 py-2 last:border-b-0"
            >
              <AssignedItemGlyph
                icon={item.icon}
                color={item.color}
                size={26}
              />
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 text-sm text-text-2 tabular-nums">
                    {item.quantity}×
                  </span>
                  <span className="truncate font-medium text-foreground text-sm">
                    {item.name}
                  </span>
                </span>
                <span className="mt-px block truncate text-[11px] text-text-3">
                  {[
                    item.category,
                    item.eventDateLabel ?? t("attendees.create.itemWholeEvent"),
                    t("attendees.create.itemNotIssued"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <StatusBadge
                label={t("attendees.create.itemPendingReview")}
                tone="warning"
              />
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={disabled}
                      aria-label={t("attendees.create.removeItemAria", {
                        name: item.name,
                      })}
                      className="size-6 text-text-3 hover:text-foreground"
                    />
                  }
                >
                  <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onRemoveItem(item.tempId)}
                  >
                    <Trash2Icon aria-hidden="true" />
                    {t("attendees.items.remove")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      {canAdd ? (
        <AssignItemDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          attendeeName={attendeeName}
          eligibleItems={eligibleItems}
          approvalEnabled={false}
          onAssign={(specs) => {
            const staged = specs.flatMap((spec) => {
              const option = eligibleItems.find(
                (entry) => entry.id === spec.itemId,
              );
              return option
                ? [specToStagedItem(spec, option, crypto.randomUUID())]
                : [];
            });
            if (staged.length > 0) onAddItems(staged);
            setDialogOpen(false);
          }}
        />
      ) : null}
    </DrawerSection>
  );
};
