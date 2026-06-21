import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { Undo2Icon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/item-assignment/assigned-item-glyph";
import {
  type CheckInItemLockReason,
  type CheckInItemRowView,
  getCheckInItemLockReason,
} from "../lib/check-in-items";
import { CheckInQuantityStepper } from "./check-in-quantity-stepper";

type Props = {
  row: CheckInItemRowView;
  single: boolean;
  activeDateLabel: string;
  canIssue: boolean;
  busy: boolean;
  onIssue: (recordIds: string[]) => void;
  onUndo: (recordIds: string[]) => void;
};

/** Lock reason → its compact label + tone. Only item-level / permission reasons. */
const REASON_LABEL: Record<CheckInItemLockReason, TranslationKey> = {
  pending: "events.checkIn.items.pending",
  revoked: "events.checkIn.items.revoked",
  "no-permission": "events.checkIn.items.noPermission",
};
const REASON_CLASS: Record<CheckInItemLockReason, string> = {
  pending: "text-status-orange-fg",
  revoked: "text-status-red-fg",
  "no-permission": "text-text-3",
};

/**
 * One item group scoped to the active date. Issues approved-unissued copies
 * (with a quantity stepper when more than one remains) and undoes issued copies.
 * A row locks only for item-level reasons (`pending`/`revoked`) or a missing
 * issue permission — never because the attendee is pending (0035): a pending
 * attendee's approved items stay issuable.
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
  const reason = getCheckInItemLockReason(row, canIssue);
  const locked = reason !== null;
  const fullyIssued = row.issuable === 0 && row.issued > 0;
  const partlyIssued = row.issued > 0 && row.issuable > 0;
  const qty = Math.min(Math.max(quantity, 1), Math.max(row.issuable, 1));

  const scopeText = single
    ? null
    : row.scope === "active-date"
      ? t("events.checkIn.items.scopeActiveDate", { date: activeDateLabel })
      : t("events.checkIn.items.scopeEventLevel");

  return (
    <div
      className={cn(
        "flex items-center gap-3 border-border-1 border-b px-3 py-2.5 last:border-b-0",
        fullyIssued && "bg-status-green-soft/40",
      )}
    >
      <AssignedItemGlyph icon={row.icon} color={row.color} size={40} />
      <div className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground text-sm">
          {row.assigned > 1 ? `${row.assigned}× ` : ""}
          {row.name}
        </span>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {locked ? (
            <>
              {scopeText && (
                <span className="text-[11px] text-text-3">{scopeText}</span>
              )}
              <span
                className={cn(
                  "font-semibold text-[11px]",
                  REASON_CLASS[reason],
                )}
              >
                {t(REASON_LABEL[reason])}
              </span>
            </>
          ) : (
            <>
              {scopeText && <ScopePill>{scopeText}</ScopePill>}
              {fullyIssued && (
                <span className="font-semibold text-[11px] text-status-green-fg">
                  {t("events.checkIn.items.issued")}
                </span>
              )}
              {partlyIssued && (
                <span className="font-semibold text-[11px] text-status-orange-fg">
                  {t("events.checkIn.items.issuedOf", {
                    issued: row.issued,
                    assigned: row.assigned,
                  })}
                </span>
              )}
            </>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {locked ? (
          <span className="rounded-md bg-surface-3 px-2.5 py-1 font-medium text-[11px] text-text-3">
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
              <CheckInQuantityStepper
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

/** Soft brand "label pill" with a leading dot — marks an item's date scope (v2.5 §7). */
const ScopePill = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2 py-0.5 font-medium text-[11px] text-brand-soft-fg">
    <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
    {children}
  </span>
);
