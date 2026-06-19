import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { useMemo, useState } from "react";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eligibleItems: readonly AssignableItemOption[];
  activeDateId: string | null;
  /** Approved items skip review; without `item.approve` new copies start pending. */
  canApproveItems: boolean;
  busy: boolean;
  onAssign: (specs: AssignSpec[]) => Promise<boolean>;
};

/**
 * Minimal in-check-in assign flow over the shared assign action: pick an
 * eligible item, a quantity, and (for date-specific items) the date — defaulting
 * to the active check-in date. New copies are approved when the user can approve,
 * otherwise pending review.
 */
export const AssignItemDialog = ({
  open,
  onOpenChange,
  eligibleItems,
  activeDateId,
  canApproveItems,
  busy,
  onAssign,
}: Props) => {
  const t = useTranslation();
  const [itemId, setItemId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [dateId, setDateId] = useState<string>("");

  const selected = useMemo(
    () => eligibleItems.find((item) => item.id === itemId),
    [eligibleItems, itemId],
  );
  const dateOptions = selected?.supportsDates ? selected.dates : [];
  const resolvedDateId =
    dateOptions.length === 0
      ? null
      : dateOptions.some((date) => date.id === dateId)
        ? dateId
        : (dateOptions.find((date) => date.id === activeDateId)?.id ??
          dateOptions[0]?.id ??
          null);

  const submit = async () => {
    if (!selected) return;
    const spec: AssignSpec = {
      itemId: selected.id,
      eventDateId: selected.supportsDates ? resolvedDateId : null,
      quantity,
      status: canApproveItems ? "APPROVED" : "PENDING",
    };
    if (await onAssign([spec])) {
      onOpenChange(false);
      setItemId("");
      setQuantity(1);
      setDateId("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("events.checkIn.items.addExtra")}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-1">
          <Select
            value={itemId}
            onValueChange={(value) => setItemId(value ?? "")}
          >
            <SelectTrigger aria-label={t("events.checkIn.items.addExtra")}>
              <SelectValue placeholder={t("events.checkIn.items.title")} />
            </SelectTrigger>
            <SelectContent>
              {eligibleItems.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {dateOptions.length > 0 && (
            <Select
              value={resolvedDateId ?? ""}
              onValueChange={(value) => setDateId(value ?? "")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dateOptions.map((date) => (
                  <SelectItem key={date.id} value={date.id}>
                    {date.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("events.checkIn.remarks.cancel")}
          </Button>
          <Button onClick={() => void submit()} disabled={busy || !selected}>
            {t("events.checkIn.items.addExtra")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
