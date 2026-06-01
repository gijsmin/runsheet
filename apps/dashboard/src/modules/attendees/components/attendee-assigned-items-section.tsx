import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { PackageIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { AssignItemInput } from "@/modules/attendees/api/use-assigned-item-mutations";
import {
  type AssignItemEligibleItem,
  type AssignItemEventDate,
  AttendeeAssignItemDialog,
} from "@/modules/attendees/components/attendee-assign-item-dialog";
import {
  AttendeeAssignedItemRow,
  type SupportedAssignedItemStatus,
  type SupportedAttendeeAssignedItem,
} from "@/modules/attendees/components/attendee-assigned-item-row";
import { AttendeeTabEmptyState } from "@/modules/attendees/components/attendee-tab-empty-state";
import { formatAssignedItemDate } from "@/modules/attendees/lib/assigned-item-display";
import type { AttendeeAssignedItem } from "@/modules/attendees/lib/attendee-detail-records";

export type AttendeeAssignedItemsSectionProps = {
  /** Only assigned-item records the viewer may see; server stays authoritative. */
  assignedItems: readonly AttendeeAssignedItem[];
  /** Eligible items for the assign picker (already scoped by the container). */
  eligibleItems: readonly AssignItemEligibleItem[];
  /** Event dates for optional item date scoping. */
  eventDates: readonly AssignItemEventDate[];
  /** Event timezone for assigned-item date lines. */
  timezone: string;
  /** `item.assign` gates assign + remove; false on archived events. */
  canAssign: boolean;
  assignItem: (input: AssignItemInput) => Promise<unknown>;
  removeAssignedItem: (assignedItemId: string) => Promise<unknown>;
  onChanged: () => void;
};

/**
 * Overview-owned assigned-items block (0029 scope): assign, remove, and status
 * display only. Multiple identical assigned units are grouped visually as
 * quantities, but remove still targets one concrete assigned-item id at a time.
 */
export const AttendeeAssignedItemsSection = ({
  assignedItems,
  eligibleItems,
  eventDates,
  timezone,
  canAssign,
  assignItem,
  removeAssignedItem,
  onChanged,
}: AttendeeAssignedItemsSectionProps) => {
  const t = useTranslation();
  const [pendingRemoval, setPendingRemoval] =
    useState<AttendeeAssignedItem | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const groupedItems = useMemo(
    () => groupAssignedItems(assignedItems),
    [assignedItems],
  );
  const hasItems = groupedItems.length > 0;

  return (
    <DrawerSection
      title={t("attendees.items.sectionTitle")}
      action={
        canAssign ? (
          <AttendeeAssignItemDialog
            eligibleItems={eligibleItems}
            eventDates={eventDates}
            onAssign={assignItem}
            onAssigned={onChanged}
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 gap-1 px-2 text-brand-soft-fg text-xs hover:text-brand"
              >
                <PlusIcon className="size-3" aria-hidden="true" />
                {t("attendees.items.addItem")}
              </Button>
            }
          />
        ) : undefined
      }
    >
      {hasItems ? (
        <>
          <div className="overflow-hidden rounded-[10px] border border-border-2">
            {groupedItems.map((group) => (
              <AttendeeAssignedItemRow
                key={group.key}
                assignedItem={group.assignedItem}
                quantity={group.quantity}
                dateLabel={formatAssignedItemDate(
                  group.assignedItem.eventDate,
                  timezone,
                )}
                canRemove={canAssign}
                removing={removingId === group.assignedItem.id}
                onRemove={() => setPendingRemoval(group.assignedItem)}
              />
            ))}
          </div>
          {!canAssign ? (
            <p className="mt-2 text-text-3 text-xs">
              {t("attendees.items.viewOnlyNote")}
            </p>
          ) : null}
        </>
      ) : (
        <AttendeeTabEmptyState
          icon={<PackageIcon aria-hidden="true" />}
          title={t("attendees.items.emptyTitle")}
          description={t("attendees.items.emptyDescription")}
        />
      )}

      <Dialog
        open={pendingRemoval !== null}
        onOpenChange={(next) => {
          if (!next) setPendingRemoval(null);
        }}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{t("attendees.items.removeConfirmTitle")}</DialogTitle>
            <DialogDescription>
              {t("attendees.items.removeConfirmDescriptionPrefix")}{" "}
              <strong className="font-semibold text-foreground">
                {pendingRemoval?.item.name}
              </strong>{" "}
              {t("attendees.items.removeConfirmDescriptionSuffix")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={removingId !== null}
              onClick={() => {
                const target = pendingRemoval;
                if (!target) return;
                setRemovingId(target.id);
                void removeAssignedItem(target.id)
                  .then(() => {
                    toast.success(t("attendees.items.removeSuccess"));
                    setPendingRemoval(null);
                    onChanged();
                  })
                  .catch(() => {
                    toast.error(t("attendees.items.removeError"));
                  })
                  .finally(() => setRemovingId(null));
              }}
            >
              {t("attendees.items.remove")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DrawerSection>
  );
};

type AssignedItemGroup = {
  key: string;
  assignedItem: SupportedAttendeeAssignedItem;
  quantity: number;
};

const groupAssignedItems = (
  assignedItems: readonly AttendeeAssignedItem[],
): AssignedItemGroup[] => {
  const groups = new Map<string, AssignedItemGroup>();

  for (const assignedItem of assignedItems) {
    if (!isSupportedAssignedItem(assignedItem)) continue;
    const eventDateKey = assignedItem.eventDate?.id ?? "all-dates";
    const key = `${assignedItem.item.id}:${eventDateKey}:${assignedItem.status}`;
    const existing = groups.get(key);

    if (existing) {
      existing.quantity += 1;
      continue;
    }

    groups.set(key, { key, assignedItem, quantity: 1 });
  }

  return Array.from(groups.values());
};

const SUPPORTED_ASSIGNED_ITEM_STATUSES: readonly SupportedAssignedItemStatus[] =
  ["PENDING", "APPROVED", "DECLINED"];

const isSupportedAssignedItem = (
  assignedItem: AttendeeAssignedItem,
): assignedItem is SupportedAttendeeAssignedItem =>
  SUPPORTED_ASSIGNED_ITEM_STATUSES.some(
    (status) => status === assignedItem.status,
  );
