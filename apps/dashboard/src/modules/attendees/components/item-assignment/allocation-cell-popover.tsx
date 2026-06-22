import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import {
  BadgeCheckIcon,
  BanIcon,
  CheckIcon,
  MinusIcon,
  PackageIcon,
  PlusIcon,
  RotateCcwIcon,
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

const idsByStatus = (
  cell: AllocationCell,
  status: "PENDING" | "APPROVED",
): string[] =>
  cell.records.filter((record) => record.status === status).map((r) => r.id);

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
 * Cell popover for the Attendee Detail allocation matrix — scoped to one item +
 * one column. Compact (the normal `text-sm`/`text-xs` dashboard scale): a slim
 * status bar, the approved/pending/requested breakdown, an **Approved quantity**
 * stepper, source/last-updated context, and status-scoped bulk actions.
 *
 * The stepper edits the APPROVED count only: each `+`/`−` updates a local
 * optimistic value immediately (clamped at 0) and schedules a debounced,
 * cell-scoped save — increasing assigns new approved copies, decreasing revokes
 * the oldest approved ones (pending/requested untouched). Rapid clicks coalesce
 * into one final save; a failed save reverts to the server value. The mutating
 * UI renders only for users with `item.approve`; read-only viewers see the
 * breakdown and context.
 */
export const AllocationCellPopover = ({
  cell,
  row,
  column,
  canApprove,
  canIssue,
  busy,
  requestedBySource,
  onApprove,
  onDecline,
  onRevoke,
  onIssue,
  onApproveAndIssue,
  onUndoIssue,
  onSetApprovedQuantity,
  onClose,
}: {
  cell: AllocationCell;
  row: Pick<ItemAssignmentRow, "name" | "icon" | "color">;
  column: ItemAssignmentColumn;
  canApprove: boolean;
  /** `item.issue` — shows the Issue / Mark-not-issued actions (0035). */
  canIssue: boolean;
  busy: boolean;
  /** "Partner order #1024" etc. (stories); live manual items pass nothing. */
  requestedBySource?: string | null | undefined;
  onApprove: (ids: string[]) => void;
  onDecline: (ids: string[]) => void;
  onRevoke: (ids: string[]) => void;
  /** Issue this cell's approved, not-yet-issued copies (0035). */
  onIssue: (ids: string[]) => void;
  /** Approve this cell's pending copies, then issue them + approved-unissued (0035). */
  onApproveAndIssue: (ids: {
    approveIds: string[];
    issueIds: string[];
  }) => void;
  /** Mark this cell's issued copies as not issued (0035; reversible, logged). */
  onUndoIssue: (ids: string[]) => void;
  /** Debounced, cell-scoped approved-quantity save. Resolves false on failure. */
  onSetApprovedQuantity: (target: number) => Promise<boolean>;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const { approved, pending, requested } = cell.breakdown;
  const pendingIds = idsByStatus(cell, "PENDING");
  // Issue eligibility (0035): approved + not-yet-issued can be issued; issued
  // copies can be marked not-issued. The backend re-checks; this only gates UI.
  // `issuableIds` doubles as the revoke target — issued copies are locked.
  const issuableIds = cell.records
    .filter(isAssignedItemCopyIssuable)
    .map((record) => record.id);
  const issuedIds = cell.records
    .filter(isAssignedItemCopyIssued)
    .map((record) => record.id);
  // The approved count can't drop below the already-issued copies (locked).
  const minApproved = issuedIds.length;
  const [undoIssueOpen, setUndoIssueOpen] = useState(false);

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

  const step = (delta: number) => {
    const next = Math.max(minApproved, localRef.current + delta);
    if (next === localRef.current) return;
    setLocal(next);
    debouncedSave.call(next);
  };

  const showApprove = canApprove && pending > 0;
  // Revoke only unissued approved copies — issued copies are locked (0035).
  const showRevoke = canApprove && issuableIds.length > 0;
  const showDecline = canApprove && (pending > 0 || requested > 0);
  // "Approve & issue": approve the cell's pending copies, then issue them plus any
  // already-approved unissued copies — the one-tap fulfilment path (0035).
  const showApproveAndIssue = canApprove && canIssue && pending > 0;
  const approveAndIssueIds = [...pendingIds, ...issuableIds];
  // Standalone "Issue" hides when the combined action is shown — it already issues
  // these approved copies.
  const showIssue = canIssue && issuableIds.length > 0 && !showApproveAndIssue;
  const showUndoIssue = canIssue && issuedIds.length > 0;
  const hasActions =
    showApprove ||
    showRevoke ||
    showDecline ||
    showIssue ||
    showUndoIssue ||
    showApproveAndIssue;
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

      {/* Breakdown — compact rows. */}
      <div className="flex flex-col gap-1.5">
        <BreakdownRow
          tone="approved"
          label={t("attendees.items.status.approved")}
          count={approved}
        />
        <BreakdownRow
          tone="pending"
          label={t("attendees.items.status.pending")}
          count={pending}
        />
        <BreakdownRow
          tone="requested"
          label={t("attendees.items.status.requested")}
          count={requested}
          hollow
        />
        {issuedIds.length > 0 ? (
          <BreakdownRow
            tone="issued"
            label={t("attendees.items.status.issued")}
            count={issuedIds.length}
          />
        ) : null}
      </div>

      {/* Approved-quantity stepper — one-line control; optimistic + debounced. */}
      {canApprove ? (
        <div className="flex items-center justify-between gap-2 rounded-md bg-sidebar px-2.5 py-1.5">
          <span className="whitespace-nowrap text-muted-foreground text-sm">
            {t("attendees.items.approvedQuantity")}
          </span>
          <div className="flex shrink-0 items-center overflow-hidden rounded-md border border-border bg-background">
            <button
              type="button"
              className="flex size-6 items-center justify-center text-muted-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
              disabled={localApproved <= minApproved}
              aria-label={t("attendees.items.quantityDecrease")}
              onClick={() => step(-1)}
            >
              <MinusIcon className="size-3" aria-hidden="true" />
            </button>
            <output
              aria-label={t("attendees.items.quantityLabel")}
              className="grid h-6 min-w-8 place-items-center border-border border-x px-1 font-medium text-foreground text-sm tabular-nums"
            >
              {localApproved}
            </output>
            <button
              type="button"
              className="flex size-6 items-center justify-center text-muted-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={t("attendees.items.quantityIncrease")}
              onClick={() => step(1)}
            >
              <PlusIcon className="size-3" aria-hidden="true" />
            </button>
          </div>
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

      {/* Status-scoped bulk actions. */}
      {hasActions ? (
        <div className="flex flex-col gap-2">
          {showApproveAndIssue ? (
            <Button
              type="button"
              size="sm"
              className="w-full bg-brand text-white hover:bg-brand/90"
              disabled={busy}
              onClick={() =>
                onApproveAndIssue({
                  approveIds: pendingIds,
                  issueIds: approveAndIssueIds,
                })
              }
            >
              <BadgeCheckIcon className="size-4" aria-hidden="true" />
              {t("attendees.items.approveAndIssueCount", {
                count: approveAndIssueIds.length,
              })}
            </Button>
          ) : null}
          {showApprove ? (
            <Button
              type="button"
              size="sm"
              className="w-full bg-status-green text-white hover:bg-status-green/90"
              disabled={busy}
              onClick={() => onApprove(pendingIds)}
            >
              <CheckIcon className="size-4" aria-hidden="true" />
              {t("attendees.items.approvePending", { count: pending })}
            </Button>
          ) : null}
          {showIssue ? (
            <Button
              type="button"
              size="sm"
              className="w-full bg-brand text-white hover:bg-brand/90"
              disabled={busy}
              onClick={() => onIssue(issuableIds)}
            >
              <BadgeCheckIcon className="size-4" aria-hidden="true" />
              {t("attendees.items.issueCount", { count: issuableIds.length })}
            </Button>
          ) : null}
          {showUndoIssue ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              disabled={busy}
              onClick={() => setUndoIssueOpen(true)}
            >
              <RotateCcwIcon className="size-4" aria-hidden="true" />
              {t("attendees.items.undoIssueCount", { count: issuedIds.length })}
            </Button>
          ) : null}
          {showDecline || showRevoke ? (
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
      ) : null}

      <ConfirmDialog
        open={undoIssueOpen}
        onOpenChange={setUndoIssueOpen}
        tone="destructive"
        title={t("attendees.items.undoIssueTitle", { name: row.name })}
        description={t("attendees.items.undoIssueDescription", {
          count: issuedIds.length,
          name: row.name,
        })}
        confirmLabel={t("attendees.items.undoIssueConfirm")}
        confirming={busy}
        onConfirm={() => {
          onUndoIssue(issuedIds);
          setUndoIssueOpen(false);
        }}
      />
    </div>
  );
};
