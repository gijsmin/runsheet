import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";
import { LockIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AssignedItemRowDensity } from "@/modules/attendees/components/assigned-items/assigned-item-group-row";
import { STATUS_TONE_CLASS } from "@/modules/attendees/components/assigned-items/assigned-item-status";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import { RemoveAllAllocationsDialog } from "@/modules/attendees/components/assigned-items/remove-all-allocations-dialog";
import { ASSIGNED_ITEM_GROUP_STATUS_LABEL_KEY } from "@/modules/attendees/lib/assigned-items-constants";
import {
  type ExpandedAllocationRow,
  getExpandedAllocationRows,
  getRemovableCounts,
} from "@/modules/attendees/lib/assigned-items-presentation";
import type {
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
} from "@/modules/attendees/lib/assigned-items-types";

const VISIBLE_ROW_CAP = 8;

/**
 * Inline allocation editor — the body the row expands into. Each date is an
 * editable quantity row (locked/fully-issued rows are read-only). Edits are
 * local until "Save changes" commits them as one operation; reducing below the
 * issued count is guarded. "Remove all" clears the unissued allocations.
 */
export const AssignedItemExpandedEditor = ({
  row,
  timezone,
  capabilities,
  density,
  canManage,
  focusContextKey,
  focusNonce,
  onSave,
  onRemoveAll,
  onClose,
}: {
  row: AssignedItemGroupRow;
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  density: AssignedItemRowDensity;
  canManage: boolean;
  /** Context key to scroll to + highlight (chip click). */
  focusContextKey?: string | null | undefined;
  /** Bumped per chip click so re-focusing the same row re-triggers. */
  focusNonce?: number | undefined;
  onSave: (desired: ReadonlyMap<string, number>) => Promise<boolean>;
  onRemoveAll: () => Promise<boolean>;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const isMobile = density === "mobile";
  const rows = getExpandedAllocationRows(row, timezone, {
    issuingEnabled: capabilities.issuingEnabled,
  });
  const counts = getRemovableCounts(row);

  const [edits, setEdits] = useState<Map<string, number>>(new Map());
  const [errorKeys, setErrorKeys] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());

  // Reset local edits when the underlying server quantities change (refetch).
  const signature = rows
    .map((item) => `${item.contextKey}:${item.quantity}`)
    .join("|");
  useEffect(() => {
    setEdits(new Map());
    setErrorKeys(new Set());
  }, [signature]);

  useEffect(() => {
    if (!focusContextKey) return;
    setHighlightKey(focusContextKey);
    rowRefs.current
      .get(focusContextKey)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const timer = setTimeout(() => setHighlightKey(null), 2000);
    return () => clearTimeout(timer);
  }, [focusContextKey, focusNonce]);

  const valueFor = (item: ExpandedAllocationRow): number =>
    edits.get(item.contextKey) ?? item.quantity;
  const isDirty = (item: ExpandedAllocationRow): boolean =>
    valueFor(item) !== item.quantity;
  const anyDirty = rows.some(isDirty);
  const hasGuardError = errorKeys.size > 0;

  const handleChange = (item: ExpandedAllocationRow, next: number) => {
    if (item.issuedDataAvailable && next < item.issued) {
      // Guard: clamp to the minimum valid quantity and flag the row.
      setEdits((prev) => new Map(prev).set(item.contextKey, item.issued));
      setErrorKeys((prev) => new Set(prev).add(item.contextKey));
      return;
    }
    setErrorKeys((prev) => {
      if (!prev.has(item.contextKey)) return prev;
      const nextSet = new Set(prev);
      nextSet.delete(item.contextKey);
      return nextSet;
    });
    setEdits((prev) => new Map(prev).set(item.contextKey, next));
  };

  const revertRow = (item: ExpandedAllocationRow) => {
    setEdits((prev) => {
      const next = new Map(prev);
      next.delete(item.contextKey);
      return next;
    });
    setErrorKeys((prev) => {
      const next = new Set(prev);
      next.delete(item.contextKey);
      return next;
    });
  };

  const cancelChanges = () => {
    setEdits(new Map());
    setErrorKeys(new Set());
  };

  const handleSave = async () => {
    if (hasGuardError || !anyDirty || saving) return;
    setSaving(true);
    const desired = new Map(
      rows.map((item) => [item.contextKey, valueFor(item)]),
    );
    const ok = await onSave(desired);
    setSaving(false);
    if (ok) onClose();
  };

  const handleRemoveAll = async () => {
    setRemoving(true);
    const ok = await onRemoveAll();
    setRemoving(false);
    if (ok) {
      setRemoveOpen(false);
      onClose();
    }
  };

  const visibleRows = showAll ? rows : rows.slice(0, VISIBLE_ROW_CAP);
  const hiddenCount = rows.length - VISIBLE_ROW_CAP;

  const footerNote = hasGuardError
    ? { text: t("attendees.items.editorResolve"), tone: "text-status-red-fg" }
    : anyDirty
      ? {
          text: t("attendees.items.editorUnsaved"),
          tone: "text-status-yellow-fg",
        }
      : null;

  return (
    <div className="border-border-1 border-b bg-surface">
      <div>
        {visibleRows.map((item) => (
          <AllocationRow
            key={item.contextKey}
            ref={(el) => {
              if (el) rowRefs.current.set(item.contextKey, el);
              else rowRefs.current.delete(item.contextKey);
            }}
            item={item}
            value={valueFor(item)}
            dirty={isDirty(item)}
            errored={errorKeys.has(item.contextKey)}
            saving={saving}
            highlighted={highlightKey === item.contextKey}
            isMobile={isMobile}
            canManage={canManage}
            capabilities={capabilities}
            onChange={(next) => handleChange(item, next)}
            onRevert={() => revertRow(item)}
          />
        ))}
      </div>

      {hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="flex w-full items-center border-border-1 border-t px-3 py-2 font-medium text-[11px] text-brand hover:bg-hover"
        >
          {showAll
            ? t("attendees.items.showFewerDates")
            : t("attendees.items.showMoreDates", {
                count: hiddenCount,
                total: rows.length,
              })}
        </button>
      ) : null}

      {canManage ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-border-1 border-t px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={counts.removable === 0 || saving}
              onClick={() => setRemoveOpen(true)}
            >
              {t("attendees.items.removeAll")}
            </Button>
            {footerNote ? (
              <span
                className={cn("text-[11px] leading-tight", footerNote.tone)}
              >
                {footerNote.text}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {anyDirty ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={saving}
                  onClick={cancelChanges}
                >
                  {t("attendees.items.cancelChanges")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={hasGuardError || saving}
                  onClick={() => void handleSave()}
                >
                  {saving ? <Spinner data-icon="inline-start" /> : null}
                  {t("attendees.items.saveChanges")}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
              >
                {t("attendees.items.close")}
              </Button>
            )}
          </div>
        </div>
      ) : null}

      <RemoveAllAllocationsDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        itemName={row.item.name}
        removable={counts.removable}
        issued={counts.issued}
        hasUnsavedChanges={anyDirty}
        confirming={removing}
        onConfirm={() => void handleRemoveAll()}
      />
    </div>
  );
};

const AllocationRow = ({
  ref,
  item,
  value,
  dirty,
  errored,
  saving,
  highlighted,
  isMobile,
  canManage,
  capabilities,
  onChange,
  onRevert,
}: {
  ref: (el: HTMLDivElement | null) => void;
  item: ExpandedAllocationRow;
  value: number;
  dirty: boolean;
  errored: boolean;
  saving: boolean;
  highlighted: boolean;
  isMobile: boolean;
  canManage: boolean;
  capabilities: AssignedItemsCapabilities;
  onChange: (next: number) => void;
  onRevert: () => void;
}) => {
  const t = useTranslation();
  const label = item.isDateSpecific
    ? (item.dateLabel ?? "")
    : t("attendees.items.quantityLabel");
  const showStepper = canManage && item.editable;
  const rowSaving = saving && dirty;

  return (
    <div
      ref={ref}
      data-allocation-context={item.contextId ?? "none"}
      className={cn(
        "flex items-center gap-3 border-border-1 border-t px-3 py-2.5 first:border-t-0 transition-colors",
        highlighted && "bg-brand-soft/40",
        errored && "bg-status-red-soft/30",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="font-medium text-[13px] text-text-2">{label}</span>
          <AllocationDetail item={item} capabilities={capabilities} />
        </div>
        {errored ? (
          <p className="mt-1 text-[11px] text-status-red-fg leading-tight">
            {t(
              item.issued === 1
                ? "attendees.items.guardReduceBelowOne"
                : "attendees.items.guardReduceBelowMany",
              { count: item.issued },
            )}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {rowSaving ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-text-3">
            <Spinner className="size-3" />
            {t("attendees.items.saving")}
          </span>
        ) : errored ? (
          <button
            type="button"
            onClick={onRevert}
            className="font-medium text-[11px] text-brand hover:text-brand-hover"
          >
            {t("attendees.items.revertRow")}
          </button>
        ) : dirty ? (
          <span className="text-[11px] text-status-yellow-fg">
            {isMobile
              ? `• ${t("attendees.items.unsavedRow")}`
              : t("attendees.items.unsavedRowWas", { count: item.quantity })}
          </span>
        ) : null}

        {showStepper ? (
          <QuantityStepper
            value={value}
            min={0}
            disabled={saving}
            size="sm"
            className="w-[6.5rem]"
            onChange={onChange}
          />
        ) : item.locked ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-text-3">
            <LockIcon className="size-3" aria-hidden />
            {t("attendees.items.locked")}
          </span>
        ) : (
          <span className="font-medium text-foreground text-sm tabular-nums">
            {value}
          </span>
        )}
      </div>
    </div>
  );
};

/** The "· fulfilment / · status" detail kept close to the date label. */
const AllocationDetail = ({
  item,
  capabilities,
}: {
  item: ExpandedAllocationRow;
  capabilities: AssignedItemsCapabilities;
}) => {
  const t = useTranslation();
  if (item.hasPending) {
    return (
      <>
        <Sep />
        <span
          className={cn("font-medium text-[11px]", STATUS_TONE_CLASS.PENDING)}
        >
          {t("attendees.items.status.pending")}
        </span>
      </>
    );
  }
  if (item.status === "DECLINED" || item.status === "REVOKED") {
    return (
      <>
        <Sep />
        <span
          className={cn(
            "font-medium text-[11px]",
            STATUS_TONE_CLASS[item.status],
          )}
        >
          {t(
            ASSIGNED_ITEM_GROUP_STATUS_LABEL_KEY[item.status] as TranslationKey,
          )}
        </span>
      </>
    );
  }
  if (capabilities.issuingEnabled) {
    return (
      <>
        <Sep />
        <span className="text-[11px] text-text-3">
          {item.issued > 0
            ? t("attendees.items.subline.issuedCount", { count: item.issued })
            : t("attendees.items.subline.notIssued")}
        </span>
      </>
    );
  }
  return null;
};

const Sep = () => <span className="text-[11px] text-text-4">·</span>;
