import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@runsheet/ui/components/ui/dialog";
import { Field, FieldLabel } from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { AssignItemInput } from "@/modules/attendees/api/use-assigned-item-mutations";

const ALL_DATES_VALUE = "__all__";

export type AssignItemEligibleItem = { id: string; name: string };
export type AssignItemEventDate = { id: string; label: string };

/**
 * Assign-item picker (design `AssignedItemsSection` Assign affordance): an
 * eligible-item select + an optional event-date select + a quantity (>= 1) that
 * expands to N rows server-side. The eligible-item list is pre-filtered for UX
 * only; the server is authoritative on scope/targeting (spec 0029 §Implementation
 * Notes). No issuing/allocation controls — assign creates `approved` rows only.
 */
export const AttendeeAssignItemDialog = ({
  eligibleItems,
  eventDates,
  trigger,
  onAssign,
  onAssigned,
}: {
  eligibleItems: readonly AssignItemEligibleItem[];
  eventDates: readonly AssignItemEventDate[];
  trigger: React.ReactElement;
  onAssign: (input: AssignItemInput) => Promise<unknown>;
  onAssigned: () => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [itemId, setItemId] = useState<string | null>(null);
  const [eventDateId, setEventDateId] = useState<string>(ALL_DATES_VALUE);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setItemId(null);
    setEventDateId(ALL_DATES_VALUE);
    setQuantity(1);
    setError(null);
    setBusy(false);
  };

  const selectedItemName = eligibleItems.find(
    (item) => item.id === itemId,
  )?.name;
  const hasItems = eligibleItems.length > 0;

  const submit = () => {
    if (!itemId) return;
    setBusy(true);
    setError(null);
    void onAssign({
      itemId,
      quantity: Math.max(1, Math.trunc(quantity)),
      ...(eventDateId === ALL_DATES_VALUE ? {} : { eventDateId }),
    })
      .then(() => {
        toast.success(t("attendees.items.assignSuccess"));
        setOpen(false);
        reset();
        onAssigned();
      })
      .catch(() => {
        setError(t("attendees.items.assignError"));
      })
      .finally(() => setBusy(false));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) reset();
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("attendees.items.assignTitle")}</DialogTitle>
          <DialogDescription>
            {t("attendees.items.assignDescription")}
          </DialogDescription>
        </DialogHeader>

        {hasItems ? (
          <div className="grid gap-4">
            <Field>
              <FieldLabel htmlFor="assign-item">
                {t("attendees.items.itemLabel")}
              </FieldLabel>
              <Select
                value={itemId ?? ""}
                disabled={busy}
                onValueChange={(next) => {
                  if (next !== null) setItemId(next);
                }}
              >
                <SelectTrigger id="assign-item" className="w-full">
                  <SelectValue>
                    {selectedItemName ?? (
                      <span className="text-muted-foreground">
                        {t("attendees.items.itemPlaceholder")}
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {eligibleItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            {eventDates.length > 0 ? (
              <Field>
                <FieldLabel htmlFor="assign-date">
                  {t("attendees.items.dateLabel")}
                </FieldLabel>
                <Select
                  value={eventDateId}
                  disabled={busy}
                  onValueChange={(next) => {
                    if (next !== null) setEventDateId(next);
                  }}
                >
                  <SelectTrigger id="assign-date" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_DATES_VALUE}>
                      {t("attendees.items.dateAllDates")}
                    </SelectItem>
                    {eventDates.map((date) => (
                      <SelectItem key={date.id} value={date.id}>
                        {date.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : null}

            <Field>
              <FieldLabel htmlFor="assign-quantity">
                {t("attendees.items.quantityLabel")}
              </FieldLabel>
              <Input
                id="assign-quantity"
                type="number"
                min={1}
                step={1}
                value={quantity}
                disabled={busy}
                onChange={(changeEvent) => {
                  const next = Number(changeEvent.target.value);
                  setQuantity(Number.isFinite(next) && next >= 1 ? next : 1);
                }}
                className="w-24"
              />
            </Field>

            {error ? <p className="text-destructive text-sm">{error}</p> : null}
          </div>
        ) : (
          <p className="text-text-2 text-sm">
            {t("attendees.items.noEligibleItems")}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => setOpen(false)}
          >
            {t("attendees.items.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy || !itemId || !hasItems}
            onClick={submit}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("attendees.items.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
