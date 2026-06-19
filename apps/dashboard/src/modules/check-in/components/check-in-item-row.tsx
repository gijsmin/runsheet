import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { MinusIcon, PlusIcon, Undo2Icon } from "lucide-react";
import { useState } from "react";
import { ItemGlyph } from "@/modules/items/components/item-glyph";
import type { CheckInItemRowView } from "../lib/check-in-items";

type Props = {
  row: CheckInItemRowView;
  single: boolean;
  activeDateLabel: string;
  canIssue: boolean;
  busy: boolean;
  onIssue: (recordIds: string[]) => void;
  onUndo: (recordIds: string[]) => void;
};

/**
 * One item group scoped to the active date. Issues approved-unissued copies
 * (with a quantity stepper when more than one remains) and undoes issued copies.
 * Pending copies are locked until approved; issuing is disabled without permission.
 */
export const CheckInItemRow = ({
  row,
  single,
  activeDateLabel,
  canIssue,
  busy,
  onIssue,
  onUndo,
}: Props) => {
  const t = useTranslation();
  const [quantity, setQuantity] = useState(1);
  const fullyIssued = row.issuable === 0 && row.issued > 0;
  const partlyIssued = row.issued > 0 && row.issuable > 0;
  const lockedOnly = row.issuable === 0 && row.issued === 0 && row.pending > 0;
  const qty = Math.min(Math.max(quantity, 1), Math.max(row.issuable, 1));

  return (
    <div
      className={cn(
        "flex items-center gap-3 border-border-1 border-b px-3 py-2 last:border-b-0",
        fullyIssued && "bg-status-green-soft/40",
      )}
    >
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border-1 bg-surface-2 text-text-2">
        <ItemGlyph icon={row.icon ?? undefined} className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium text-foreground text-[12.5px]">
            {row.assigned > 1 ? `${row.assigned}× ` : ""}
            {row.name}
          </span>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          {!single && (
            <span className="text-[10px] text-text-3">
              {row.scope === "active-date"
                ? t("events.checkIn.items.scopeActiveDate", {
                    date: activeDateLabel,
                  })
                : t("events.checkIn.items.scopeEventLevel")}
            </span>
          )}
          {fullyIssued && (
            <span className="font-semibold text-[10.5px] text-status-green-fg">
              {t("events.checkIn.items.issued")}
            </span>
          )}
          {partlyIssued && (
            <span className="font-semibold text-[10.5px] text-status-orange-fg">
              {t("events.checkIn.items.issuedOf", {
                issued: row.issued,
                assigned: row.assigned,
              })}
            </span>
          )}
          {lockedOnly && (
            <span className="font-semibold text-[10.5px] text-status-orange-fg">
              {t("events.checkIn.items.pending")}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {lockedOnly ? (
          <span className="rounded-md bg-surface-3 px-2 py-1 font-medium text-[10.5px] text-text-3">
            {t("events.checkIn.items.locked")}
          </span>
        ) : fullyIssued ? (
          <Button
            variant="outline"
            size="sm"
            disabled={!canIssue || busy}
            onClick={() => onUndo(row.issuedRecordIds)}
          >
            <Undo2Icon className="size-3.5" />
            {t("events.checkIn.items.undo")}
          </Button>
        ) : (
          <>
            {row.issuable > 1 && (
              <Stepper
                value={qty}
                max={row.issuable}
                onChange={setQuantity}
                disabled={!canIssue || busy}
              />
            )}
            <Button
              size="sm"
              disabled={!canIssue || busy || row.issuable === 0}
              onClick={() => onIssue(row.issuableRecordIds.slice(0, qty))}
            >
              {row.issuable > 1
                ? t("events.checkIn.items.issueCount", { count: qty })
                : t("events.checkIn.items.issue")}
            </Button>
            {partlyIssued && (
              <Button
                variant="outline"
                size="icon-sm"
                disabled={!canIssue || busy}
                aria-label={t("events.checkIn.items.undo")}
                onClick={() => onUndo(row.issuedRecordIds)}
              >
                <Undo2Icon className="size-3.5" />
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const Stepper = ({
  value,
  max,
  onChange,
  disabled,
}: {
  value: number;
  max: number;
  onChange: (next: number) => void;
  disabled: boolean;
}) => {
  const t = useTranslation();
  return (
    <div className="flex items-center rounded-md border border-border-2">
      <button
        type="button"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
        className="flex size-7 items-center justify-center text-text-2 disabled:opacity-40"
        aria-label={t("events.checkIn.items.decreaseQuantity")}
      >
        <MinusIcon className="size-3" />
      </button>
      <span className="min-w-5 text-center font-medium text-sm tabular-nums">
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        className="flex size-7 items-center justify-center text-text-2 disabled:opacity-40"
        aria-label={t("events.checkIn.items.increaseQuantity")}
      >
        <PlusIcon className="size-3" />
      </button>
    </div>
  );
};
