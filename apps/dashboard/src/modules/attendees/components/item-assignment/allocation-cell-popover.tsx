import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import {
  BanIcon,
  CheckIcon,
  MinusIcon,
  PackageIcon,
  PlusIcon,
  UserIcon,
  XIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { useDebouncedCallback } from "@/lib/use-debounced-callback";
import {
  isAssignedItemCopyIssuable,
  isAssignedItemCopyIssued,
} from "@/modules/attendees/lib/attendee-detail-items";
import type { AllocationCell } from "@/modules/attendees/lib/item-assignment/allocation-matrix";
import { planPendingReviewSplit } from "@/modules/attendees/lib/item-assignment/approved-quantity";
import type {
  ItemAssignmentColumn,
  ItemAssignmentRow,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";
import { AllocationStatusBar, TONE_BG } from "./allocation-status-bar";
import { AssignedItemGlyph } from "./assigned-item-glyph";

/** Debounce window for the approved-quantity stepper's save. */
const APPROVED_SAVE_DELAY_MS = 500;

/** "Jun 11, 16:20" — a calm relative-free stamp for the cell's last edit. */
const formatUpdatedAt = (iso: string): string =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));

/** One compact breakdown line — active rows read in foreground, zero rows mute. */
const BreakdownRow = ({
  tone,
  label,
  count,
  hollow,
}: {
  tone: "approved" | "pending" | "requested" | "issued";
  label: string;
  count: number;
  hollow?: boolean;
}) => {
  const active = count > 0;
  return (
    <div className="flex items-center justify-between">
      <span
        className={cn(
          "flex items-center gap-2 text-sm",
          active ? "text-foreground" : "text-muted-foreground",
        )}
      >
        <span
          className={cn(
            "size-2 shrink-0 rounded-full",
            hollow
              ? "border-[1.5px] border-status-blue"
              : tone === "issued"
                ? "bg-brand"
                : TONE_BG[tone],
          )}
          aria-hidden="true"
        />
        {label}
      </span>
      <span
        className={cn(
          "text-sm tabular-nums",
          active ? "font-medium text-foreground" : "text-muted-foreground",
        )}
      >
        {count}
      </span>
    </div>
  );
};

/** A muted metadata line; wrapped text aligns under the text, not the icon. */
const MetaRow = ({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) => (
  <div className="flex items-start gap-1.5">
    <span className="mt-px shrink-0" aria-hidden="true">
      {icon}
    </span>
    <span className="min-w-0 flex-1 leading-snug">{children}</span>
  </div>
);

/**
 * Compact −/input/+ count control. The input takes typed numbers (draft-string
 * state, committed on blur/Enter and clamped to `[min, max]`); the buttons step
 * by one through the same commit path. Escape reverts an uncommitted draft.
 */
const CountInput = ({
  value,
  min,
  max,
  onCommit,
  inputAriaLabel,
  decreaseAriaLabel,
  increaseAriaLabel,
}: {
  value: number;
  min: number;
  max?: number | undefined;
  onCommit: (next: number) => void;
  inputAriaLabel: string;
  decreaseAriaLabel: string;
  increaseAriaLabel: string;
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  const clamp = (next: number): number => {
    const floored = Math.max(min, Math.trunc(next));
    return max === undefined ? floored : Math.min(max, floored);
  };
  const commitDraft = () => {
    if (draft === null) return;
    setDraft(null);
    const parsed = Number.parseInt(draft, 10);
    if (Number.isNaN(parsed)) return;
    const next = clamp(parsed);
    if (next !== value) onCommit(next);
  };

  return (
    <div className="flex shrink-0 items-center overflow-hidden rounded-md border border-border bg-background">
      <button
        type="button"
        className="flex size-6 items-center justify-center text-muted-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
        disabled={value <= min}
        aria-label={decreaseAriaLabel}
        onClick={() => onCommit(clamp(value - 1))}
      >
        <MinusIcon className="size-3" aria-hidden="true" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label={inputAriaLabel}
        value={draft ?? String(value)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            commitDraft();
            event.currentTarget.blur();
          } else if (event.key === "Escape") {
            setDraft(null);
          }
        }}
        className="h-6 w-9 border-border border-x bg-transparent text-center font-medium text-foreground text-sm tabular-nums focus:outline-none focus-visible:bg-accent"
      />
      <button
        type="button"
        className="flex size-6 items-center justify-center text-muted-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
        disabled={max !== undefined && value >= max}
        aria-label={increaseAriaLabel}
        onClick={() => onCommit(clamp(value + 1))}
      >
        <PlusIcon className="size-3" aria-hidden="true" />
      </button>
    </div>
  );
};

/**
 * Cell popover for the Attendee Detail allocation matrix — scoped to one item +
 * one column. Compact (the normal `text-sm`/`text-xs` dashboard scale): a slim
 * status bar, the breakdown, then ONE quantity control per state:
 *
 * - **Review mode** (`canApprove` and the cell has pending copies): an
 *   amber-tinted review block with an approve-count input (default = all
 *   pending) and a primary action whose label is the contract — "Approve N
 *   pending" for a full grant, "Approve X · decline Y" for a partial grant
 *   (the remainder is declined, resolving the request). The approved-quantity
 *   stepper is hidden until the request is resolved.
 * - **Post-review** (nothing pending): the green-tinted **Approved quantity**
 *   control — typed input + steppers, debounced cell-scoped save. Increasing
 *   assigns new approved copies, decreasing revokes the oldest unissued ones;
 *   the count is clamped so it never drops below the already-issued copies.
 *
 * Issuing is NOT offered here — that lives on the check-in surface (0035);
 * issued copies show as a read-only breakdown row only. The mutating UI
 * renders only for users with `item.approve`; read-only viewers see the
 * breakdown and context.
 */
export const AllocationCellPopover = ({
  cell,
  row,
  column,
  canApprove,
  busy,
  requestedBySource,
  onDecline,
  onRevoke,
  onReviewPending,
  onSetApprovedQuantity,
  onClose,
}: {
  cell: AllocationCell;
  row: Pick<ItemAssignmentRow, "name" | "icon" | "color">;
  column: ItemAssignmentColumn;
  canApprove: boolean;
  busy: boolean;
  /** "Partner order #1024" etc. (stories); live manual items pass nothing. */
  requestedBySource?: string | null | undefined;
  onDecline: (ids: string[]) => void;
  onRevoke: (ids: string[]) => void;
  /** Resolve the cell's pending request: approve N, decline the remainder. */
  onReviewPending: (ids: {
    approveIds: readonly string[];
    declineIds: readonly string[];
  }) => void;
  /** Debounced, cell-scoped approved-quantity save. Resolves false on failure. */
  onSetApprovedQuantity: (target: number) => Promise<boolean>;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const { approved, pending, requested } = cell.breakdown;
  const pendingIds = cell.records
    .filter((record) => record.status === "PENDING")
    .map((record) => record.id);
  // Issued copies are read-only context here (issuing lives in check-in, 0035);
  // `issuableIds` is the revoke target — issued copies are locked.
  const issuableIds = cell.records
    .filter(isAssignedItemCopyIssuable)
    .map((record) => record.id);
  const issuedIds = cell.records
    .filter(isAssignedItemCopyIssued)
    .map((record) => record.id);
  // The approved count can't drop below the already-issued copies (locked).
  const minApproved = issuedIds.length;

  // Review mode: an unresolved pending request owns the popover's single
  // quantity control — the add-stepper next to a pending request would invite
  // approving *new* copies alongside the unresolved ones (the 10 → 16 trap).
  const reviewMode = canApprove && pending > 0;
  const [approveCount, setApproveCount] = useState(pending);

  useEffect(() => {
    setApproveCount(pending);
  }, [pending]);
  const declineCount = Math.max(0, pending - approveCount);

  // Local optimistic approved quantity; the server count is the source of truth.
  const serverApproved = approved;
  const [localApproved, setLocalApproved] = useState(serverApproved);
  const localRef = useRef(serverApproved);
  const serverRef = useRef(serverApproved);
  serverRef.current = serverApproved;

  const setLocal = (next: number) => {
    localRef.current = next;
    setLocalApproved(next);
  };

  const debouncedSave = useDebouncedCallback((target: number) => {
    void onSetApprovedQuantity(target).then((ok) => {
      // Revert to the latest server value if the save failed (or was a no-op).
      if (!ok) setLocal(serverRef.current);
    });
  }, APPROVED_SAVE_DELAY_MS);

  // Re-sync to the server value when it changes (a save's refetch, or an external
  // edit) — but never while a debounced save is queued, so optimistic clicks hold.
  useEffect(() => {
    if (!debouncedSave.isPending()) setLocal(serverApproved);
  }, [serverApproved, debouncedSave]);

  const commitApproved = (next: number) => {
    if (next === localRef.current) return;
    setLocal(next);
    debouncedSave.call(next);
  };

  // Revoke only unissued approved copies — issued copies are locked (0035).
  const showRevoke = canApprove && issuableIds.length > 0;
  const showDecline = canApprove && (pending > 0 || requested > 0);
  const hasActions = showRevoke || showDecline;
  const hasContext =
    cell.records.length > 0 ||
    Boolean(requestedBySource) ||
    Boolean(cell.lastUpdatedBy);

  const isDate = column.kind === "date";
  const isQuantity = column.kind === "quantity";

  return (
    <div className="flex flex-col gap-3">
      {/* Header: glyph + tight title/subtitle + close. */}
      <div className="flex items-start gap-2.5">
        <AssignedItemGlyph icon={row.icon} color={row.color} size={26} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate font-semibold text-foreground text-sm">
            {row.name}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-muted-foreground text-xs">
            {isDate ? (
              <>
                <span
                  className={cn(
                    "size-1.5 shrink-0 rounded-full",
                    column.date?.isShowDay ? "bg-brand" : "bg-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <span className="truncate">{column.date?.label}</span>
              </>
            ) : isQuantity ? (
              // Single/zero-date events: one neutral quantity scope — never the
              // misleading "No date · Event" split.
              <span className="truncate">
                {t("attendees.items.quantityLabel")}
              </span>
            ) : (
              <span className="truncate">
                {`${t("attendees.items.noDate")} · ${t("attendees.create.eventColumnLabel")}`}
              </span>
            )}
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="-mr-1.5 -mt-1 shrink-0 text-muted-foreground"
          aria-label={t("attendees.items.close")}
          onClick={onClose}
        >
          <XIcon className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {/* Slim status bar — omitted entirely when the cell is empty. */}
      {cell.total > 0 ? (
        <AllocationStatusBar breakdown={cell.breakdown} variant="bar" />
      ) : null}

      {/* Breakdown — compact rows. In review mode the pending row lives inside
          the review block below; `requested` is portal-only and hides at 0. */}
      <div className="flex flex-col gap-1.5">
        <BreakdownRow
          tone="approved"
          label={t("attendees.items.status.approved")}
          count={approved}
        />
        {!reviewMode ? (
          <BreakdownRow
            tone="pending"
            label={t("attendees.items.status.pending")}
            count={pending}
          />
        ) : null}
        {requested > 0 ? (
          <BreakdownRow
            tone="requested"
            label={t("attendees.items.status.requested")}
            count={requested}
            hollow
          />
        ) : null}
        {issuedIds.length > 0 ? (
          <BreakdownRow
            tone="issued"
            label={t("attendees.items.status.issued")}
            count={issuedIds.length}
          />
        ) : null}
      </div>

      {/* Review mode: resolve the pending request — approve N, decline the rest. */}
      {reviewMode ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 rounded-md bg-status-yellow/10 px-2.5 py-2">
            <BreakdownRow
              tone="pending"
              label={t("attendees.items.status.pending")}
              count={pending}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="whitespace-nowrap text-muted-foreground text-sm">
                {t("attendees.items.approve")}
              </span>
              <CountInput
                value={approveCount}
                min={0}
                max={pending}
                onCommit={setApproveCount}
                inputAriaLabel={t("attendees.items.approve")}
                decreaseAriaLabel={t("attendees.items.quantityDecrease")}
                increaseAriaLabel={t("attendees.items.quantityIncrease")}
              />
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            className="w-full bg-status-green text-white hover:bg-status-green/90"
            disabled={busy}
            onClick={() =>
              onReviewPending(planPendingReviewSplit(pendingIds, approveCount))
            }
          >
            <CheckIcon className="size-4" aria-hidden="true" />
            {declineCount === 0
              ? t("attendees.items.approvePending", { count: pending })
              : t("attendees.items.approveSplit", {
                  approve: approveCount,
                  decline: declineCount,
                })}
          </Button>
          {declineCount > 0 ? (
            <p className="text-center text-muted-foreground text-xs">
              {t("attendees.items.reviewRemainderHint", {
                count: declineCount,
              })}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Approved-quantity control — typed input + steppers, optimistic +
          debounced. Hidden while a pending request is unresolved (review mode
          owns the quantity decision) — one quantity control per state. */}
      {canApprove && !reviewMode ? (
        <div className="flex items-center justify-between gap-2 rounded-md bg-status-green/10 px-2.5 py-1.5">
          <span className="whitespace-nowrap text-muted-foreground text-sm">
            {t("attendees.items.approvedQuantity")}
          </span>
          <CountInput
            value={localApproved}
            min={minApproved}
            onCommit={commitApproved}
            inputAriaLabel={t("attendees.items.approvedQuantity")}
            decreaseAriaLabel={t("attendees.items.quantityDecrease")}
            increaseAriaLabel={t("attendees.items.quantityIncrease")}
          />
        </div>
      ) : null}

      {/* One subtle full-bleed divider sets off the context + actions. */}
      {hasContext || hasActions ? (
        <div className="-mx-3 border-border border-t" aria-hidden="true" />
      ) : null}

      {/* Source + last-updated context. */}
      {hasContext ? (
        <div className="flex flex-col gap-1 text-muted-foreground text-xs">
          <MetaRow icon={<PackageIcon className="size-3.5" />}>
            {requestedBySource ? (
              <>
                {t("attendees.items.requestedBy", { source: "" })}
                <span className="font-medium text-brand">
                  {requestedBySource}
                </span>
              </>
            ) : (
              `${t("attendees.items.sourceLabel")} · ${t("attendees.items.sourceManual")}`
            )}
          </MetaRow>
          {cell.lastUpdatedBy ? (
            <MetaRow icon={<UserIcon className="size-3.5" />}>
              {t("attendees.items.lastUpdatedBy", { name: cell.lastUpdatedBy })}
              {cell.lastUpdatedAt
                ? ` · ${formatUpdatedAt(cell.lastUpdatedAt)}`
                : ""}
            </MetaRow>
          ) : null}
        </div>
      ) : null}

      {/* Status-scoped actions: decline all pending / revoke unissued approved. */}
      {hasActions ? (
        <div className="flex gap-2">
          {showDecline ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={busy}
              onClick={() => onDecline(pendingIds)}
            >
              <XIcon className="size-4" aria-hidden="true" />
              {t("attendees.items.decline")}
            </Button>
          ) : null}
          {showRevoke ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={busy}
              onClick={() => onRevoke(issuableIds)}
            >
              <BanIcon className="size-4" aria-hidden="true" />
              {t("attendees.items.revoke")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
