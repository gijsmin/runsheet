import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { Undo2Icon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/item-assignment/assigned-item-glyph";
import {
  type CheckInItemLockReason,
  type CheckInItemRowView,
  getCheckInItemIssue,
  getCheckInItemLockReason,
} from "../lib/check-in-items";
import { CheckInQuantityStepper } from "./check-in-quantity-stepper";

type Props = {
  row: CheckInItemRowView;
  single: boolean;
  activeDateLabel: string;
  /** `item.issue` (gated by the attendee's issuing eligibility). */
  canIssue: boolean;
  /** `item.approve` (gated the same way) — enables "Approve & issue" for pending copies. */
  canApprove: boolean;
  busy: boolean;
  /**
   * Issue the chosen copies, approving the pending subset first. `approveIds` is
   * empty for a plain issue (the handler just issues `issueIds`).
   */
  onApproveAndIssue: (ids: {
    approveIds: string[];
    issueIds: string[];
  }) => void;
  onUndo: (recordIds: string[]) => void;
};

/** Lock reason → its compact label + tone (shown as the disabled chip). */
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
 * One item group scoped to the active date. Issues approved-unissued copies and,
 * for an operator who can approve, "Approve & issue"s pending copies (approve →
 * issue in one tap); undoes issued copies. A row locks only for real blockers —
 * a pending row with no approve permission (`Pending approval`), a fully-revoked
 * row, or a missing issue permission — never because the attendee is pending
 * (0035): a pending attendee's approved items stay issuable.
 */
export const CheckInItemRow = ({
  row,
  single,
  activeDateLabel,
  canIssue,
  canApprove,
  busy,
  onApproveAndIssue,
  onUndo,
}: Props) => {
  const t = useTranslation();
  const [quantity, setQuantity] = useState(1);
  const perms = { canIssue, canApprove };
  const reason = getCheckInItemLockReason(row, perms);
  const locked = reason !== null;
  const action = getCheckInItemIssue(row, perms);
  const fullyIssued = action === null && row.issued > 0;
  const partlyIssued = action !== null && row.issued > 0;
  const issueMax = action?.issueIds.length ?? 0;
  const qty = Math.min(Math.max(quantity, 1), Math.max(issueMax, 1));

  // Copies the primary button acts on at the current quantity (approved first,
  // then pending); the pending subset is approved before issuing.
  const targetIds = action ? action.issueIds.slice(0, qty) : [];
  const approveTargets = action
    ? targetIds.filter((id) => action.approveIds.includes(id))
    : [];
  const approvingNow = approveTargets.length > 0;

  const scopeText = single
    ? null
    : row.scope === "active-date"
      ? t("events.checkIn.items.scopeActiveDate", { date: activeDateLabel })
      : t("events.checkIn.items.scopeEventLevel");

  const issueLabel =
    issueMax > 1
      ? approvingNow
        ? t("events.checkIn.items.approveAndIssueCount", { count: qty })
        : t("events.checkIn.items.issueCount", { count: qty })
      : approvingNow
        ? t("events.checkIn.items.approveAndIssue")
        : t("events.checkIn.items.issue");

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
          {scopeText &&
            (locked ? (
              <span className="text-[11px] text-text-3">{scopeText}</span>
            ) : (
              <ScopePill>{scopeText}</ScopePill>
            ))}
          {/* "Pending approval" status — surfaced unless the disabled chip on the
              right already carries it (pending lock). */}
          {row.pending > 0 && !(locked && reason === "pending") && (
            <span className="font-semibold text-[11px] text-status-orange-fg">
              {t("events.checkIn.items.pending")}
            </span>
          )}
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
          {locked && reason === "pending" && (
            <span className="text-[11px] text-text-3">
              {t("events.checkIn.items.approvalRequired")}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {action ? (
          <>
            {issueMax > 1 && (
              <CheckInQuantityStepper
                value={qty}
                max={issueMax}
                onChange={setQuantity}
                disabled={busy}
              />
            )}
            <Button
              size="sm"
              disabled={busy || targetIds.length === 0}
              onClick={() =>
                onApproveAndIssue({
                  approveIds: approveTargets,
                  issueIds: targetIds,
                })
              }
            >
              {issueLabel}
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
        ) : reason ? (
          <span
            className={cn(
              "rounded-md bg-surface-3 px-2.5 py-1 font-medium text-[11px]",
              REASON_CLASS[reason],
            )}
          >
            {t(REASON_LABEL[reason])}
          </span>
        ) : null}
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
