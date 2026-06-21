import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import { CheckInItemSelector } from "./check-in-item-selector";
import { CheckInQuantityStepper } from "./check-in-quantity-stepper";

type Props = {
  eligibleItems: readonly AssignableItemOption[];
  activeDateId: string | null;
  /** Approved items skip review; without `item.approve` new copies start pending. */
  canApproveItems: boolean;
  busy: boolean;
  onAssign: (specs: AssignSpec[]) => Promise<boolean>;
  onClose: () => void;
};

/**
 * Inline replacement for the bottom action row: pick an eligible item, set a
 * quantity, and assign — without a modal. Reuses the shared assign action
 * (`onAssign`) and resolves date-specific items to the active check-in date, the
 * same default the old dialog used. Stacks on narrow panes so the controls stay
 * thumb-friendly. Esc cancels (when the picker is closed); Enter assigns.
 */
export const CheckInAddItemInline = ({
  eligibleItems,
  activeDateId,
  canApproveItems,
  busy,
  onAssign,
  onClose,
}: Props) => {
  const t = useTranslation();
  const [selected, setSelected] = useState<AssignableItemOption | null>(null);
  const [quantity, setQuantity] = useState(1);
  // Closed on mount: the picker opens on focus/click/type. Keeping it closed
  // initially leaves the stepper/assign/cancel reachable (an open base-ui
  // combobox makes the surrounding row inert) and keyboard-navigable.
  const [selectorOpen, setSelectorOpen] = useState(false);

  // Date-specific items resolve to the active check-in date (else the item's
  // first offered date) so the inline row never needs a separate date picker.
  const resolvedDateId = useMemo(() => {
    if (!selected?.supportsDates) return null;
    const { dates } = selected;
    return (
      dates.find((date) => date.id === activeDateId)?.id ?? dates[0]?.id ?? null
    );
  }, [selected, activeDateId]);

  const canSubmit = selected !== null && !busy;

  const submit = async () => {
    if (!selected || busy) return;
    const spec: AssignSpec = {
      itemId: selected.id,
      eventDateId: selected.supportsDates ? resolvedDateId : null,
      quantity,
      status: canApproveItems ? "APPROVED" : "PENDING",
    };
    if (await onAssign([spec])) onClose();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keyboard shortcuts for the composed row; focus stays on the inner controls.
    <div
      className="flex flex-col gap-2 sm:flex-row sm:items-center"
      onKeyDown={(event) => {
        if (selectorOpen) return; // let the picker own Esc/Enter while open
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        } else if (event.key === "Enter" && canSubmit) {
          event.preventDefault();
          void submit();
        }
      }}
    >
      <div className="min-w-0 sm:flex-1">
        <CheckInItemSelector
          items={eligibleItems}
          value={selected}
          onChange={(next) => {
            setSelected(next);
            if (next) setQuantity(1);
          }}
          open={selectorOpen}
          onOpenChange={setSelectorOpen}
          disabled={busy}
        />
      </div>
      <div className="flex items-center gap-2">
        <CheckInQuantityStepper
          value={quantity}
          onChange={setQuantity}
          disabled={busy}
          className="shrink-0"
        />
        <Button
          size="sm"
          className="flex-1 sm:flex-none"
          disabled={!canSubmit}
          onClick={() => void submit()}
        >
          {t("events.checkIn.items.assign")}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0"
          aria-label={t("events.checkIn.items.cancelAssign")}
          disabled={busy}
          onClick={onClose}
        >
          <XIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
};
