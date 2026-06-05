import { useTranslation } from "@runsheet/i18n";
import { PlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import {
  AssignmentActions,
  assignmentCountLabel,
} from "@/modules/attendees/components/assigned-items/assignment-actions";
import { AssignmentDateQuantities } from "@/modules/attendees/components/assigned-items/assignment-date-quantities";
import {
  type AssignmentDraftEntry,
  AssignmentDraftList,
} from "@/modules/attendees/components/assigned-items/assignment-draft-list";
import { AssignmentSummary } from "@/modules/attendees/components/assigned-items/assignment-summary";
import { EventDateSelectorMulti } from "@/modules/attendees/components/assigned-items/event-date-selector";
import { ItemSelector } from "@/modules/attendees/components/assigned-items/item-selector";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import { ResponsiveModal } from "@/modules/attendees/components/assigned-items/responsive-modal";
import { MULTI_DATE_PREVIEW_CAP } from "@/modules/attendees/lib/assigned-items-constants";
import {
  type AssignmentIntent,
  type AssignSpec,
  resolveNewCopyStatus,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import type {
  AssignableItemOption,
  EventDateRangeOption,
} from "@/modules/attendees/lib/assigned-items-types";

/** Subtle secondary link to switch between the uniform / per-date quantity modes. */
const ModeLink = ({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean | undefined;
  children: ReactNode;
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="w-fit text-[11px] text-brand transition-colors hover:text-brand-hover disabled:opacity-50"
  >
    {children}
  </button>
);

/** Small fixed-width row label for the compact composer rows (Dates, Quantity). */
const RowLabel = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) => (
  <span
    className={`w-14 shrink-0 text-[11px] text-text-3 ${className ?? ""}`.trim()}
  >
    {children}
  </span>
);

/**
 * Compact, Linear-style assign composer (single-date, multi-date, many-dates,
 * and multiple-item drafts). The item appears once (glyph + selector row);
 * dates, quantity, and a lightweight summary read as calm inline rows rather than
 * boxed panels. Exactly ONE quantity model is visible at a time: a uniform
 * quantity by default, or the per-date "Quantity per date" rows. Each item × date
 * is a separate draft and a separate assign call upstream (one `assignItem` call
 * per spec, carrying its own quantity). No API change.
 */
export const AssignItemDialog = ({
  open,
  onOpenChange,
  attendeeName,
  attendeeDisplayId,
  eligibleItems,
  ranges,
  approvalEnabled,
  canApprove = false,
  busy = false,
  onAssign,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  attendeeName: string;
  attendeeDisplayId?: string | undefined;
  eligibleItems: readonly AssignableItemOption[];
  ranges?: readonly EventDateRangeOption[] | undefined;
  approvalEnabled: boolean;
  /** Show the secondary "Assign & approve" action (viewer holds item.approve). */
  canApprove?: boolean | undefined;
  busy?: boolean | undefined;
  onAssign: (specs: AssignSpec[]) => void;
}) => {
  const t = useTranslation();
  const draftId = useRef(0);

  const [item, setItem] = useState<AssignableItemOption | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [dateIds, setDateIds] = useState<string[]>([]);
  const [perDateMode, setPerDateMode] = useState(false);
  const [perDateQuantities, setPerDateQuantities] = useState<
    Record<string, number>
  >({});
  const [drafts, setDrafts] = useState<AssignmentDraftEntry[]>([]);

  const reset = () => {
    setItem(null);
    setQuantity(1);
    setDateIds([]);
    setPerDateMode(false);
    setPerDateQuantities({});
    setDrafts([]);
  };
  // Selecting a different item resets its date-specific state.
  const selectItem = (next: AssignableItemOption | null) => {
    setItem(next);
    setDateIds([]);
    setPerDateMode(false);
    setPerDateQuantities({});
  };

  const supportsDates = Boolean(item?.supportsDates && item.dates.length > 0);
  // A single valid date is implied (shown read-only) and always counts.
  const loneDateId =
    supportsDates && item && item.dates.length === 1
      ? (item.dates[0]?.id ?? null)
      : null;
  const effectiveDateIds: (string | null)[] = supportsDates
    ? loneDateId
      ? [loneDateId]
      : dateIds
    : [null];
  const dateLabelOf = (id: string | null): string | null =>
    id === null ? null : (item?.dates.find((d) => d.id === id)?.label ?? null);

  // Per-date quantities only apply when the per-date mode is on AND more than one
  // date is selected; otherwise the uniform quantity is the single source.
  const perDateActive = perDateMode && dateIds.length > 1;
  const quantityFor = (id: string | null): number =>
    perDateActive && id !== null
      ? (perDateQuantities[id] ?? quantity)
      : quantity;

  // Mode switch: seed per-date with the current uniform value; derive a sensible
  // uniform value back from the first selected date when leaving per-date mode.
  const enablePerDate = () => {
    setPerDateQuantities(
      Object.fromEntries(dateIds.map((id) => [id, quantity])),
    );
    setPerDateMode(true);
  };
  const disablePerDate = () => {
    const first = dateIds[0];
    setQuantity(first ? (perDateQuantities[first] ?? quantity) : quantity);
    setPerDateMode(false);
  };
  // Keep per-date state in sync with the selected dates: seed new dates with the
  // current uniform value, drop removed dates.
  const handleDatesChange = (nextIds: string[]) => {
    setDateIds(nextIds);
    if (perDateMode) {
      setPerDateQuantities((current) => {
        const next: Record<string, number> = {};
        for (const id of nextIds) next[id] = current[id] ?? quantity;
        return next;
      });
    }
  };

  const currentValid =
    item !== null &&
    quantity > 0 &&
    (!supportsDates || effectiveDateIds.length > 0);
  const currentCopies = currentValid
    ? effectiveDateIds.reduce((sum, id) => sum + quantityFor(id), 0)
    : 0;
  const draftCopies = drafts.reduce((sum, entry) => sum + entry.quantity, 0);
  const totalCopies = draftCopies + currentCopies;
  const newCopyStatus = resolveNewCopyStatus("save", approvalEnabled);

  const previewIds = effectiveDateIds.slice(0, MULTI_DATE_PREVIEW_CAP);
  const previewEntries = previewIds.map((id) => ({
    label: dateLabelOf(id),
    quantity: quantityFor(id),
  }));
  const previewOverflow = effectiveDateIds.length - previewIds.length;

  const selectedDateOptions =
    supportsDates && item
      ? item.dates
          .filter((date) => dateIds.includes(date.id))
          .map((date) => ({ id: date.id, label: date.label }))
      : [];

  const addToDraft = () => {
    if (!item || !currentValid) return;
    const base = draftId.current;
    draftId.current += effectiveDateIds.length;
    const next = effectiveDateIds.map<AssignmentDraftEntry>((id, index) => ({
      id: `draft-${base + index + 1}`,
      item,
      eventDateId: id,
      eventDateLabel: dateLabelOf(id),
      quantity: quantityFor(id),
    }));
    setDrafts((current) => [...current, ...next]);
    setItem(null);
    setQuantity(1);
    setDateIds([]);
    setPerDateMode(false);
    setPerDateQuantities({});
  };

  const editDraft = (entry: AssignmentDraftEntry) => {
    setDrafts((current) => current.filter((draft) => draft.id !== entry.id));
    setItem(entry.item);
    setQuantity(entry.quantity);
    setDateIds(entry.eventDateId ? [entry.eventDateId] : []);
    setPerDateMode(false);
    setPerDateQuantities({});
  };

  // The whole batch (drafts + current selection) shares one intent: plain
  // "Assign" creates pending rows; "Assign & approve" creates approved rows.
  const assign = (intent: AssignmentIntent) => {
    const status = resolveNewCopyStatus(intent, approvalEnabled);
    const specs: AssignSpec[] = drafts.map((entry) => ({
      itemId: entry.item.id,
      eventDateId: entry.eventDateId,
      quantity: entry.quantity,
      status,
    }));
    if (item && currentValid) {
      for (const id of effectiveDateIds) {
        specs.push({
          itemId: item.id,
          eventDateId: id,
          quantity: quantityFor(id),
          status,
        });
      }
    }
    if (specs.length > 0) onAssign(specs);
  };

  const hasItems = eligibleItems.length > 0;

  const stepperEl = (
    <QuantityStepper
      value={quantity}
      min={1}
      onChange={setQuantity}
      disabled={busy}
    />
  );
  const itemSelectorEl = (
    <ItemSelector
      items={eligibleItems}
      value={item}
      disabled={busy}
      onChange={selectItem}
    />
  );

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) reset();
      }}
      ariaTitle={t("attendees.items.assignItem")}
      className="sm:max-w-[600px]"
    >
      <div className="border-border-1 border-b px-4 py-3">
        <div className="font-medium text-foreground text-sm">
          {t("attendees.items.assignItem")}
        </div>
        <div className="text-[11.5px] text-text-3">
          {t("attendees.items.assignToPrefix")} {attendeeName}
          {attendeeDisplayId ? ` · ${attendeeDisplayId}` : null}
        </div>
      </div>

      <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto p-4">
        {hasItems ? (
          <>
            {/* Item row — the item appears once: glyph (when selected) + selector. */}
            <div className="flex items-center gap-2">
              {item ? (
                <AssignedItemGlyph
                  icon={item.icon}
                  color={item.color}
                  size={26}
                />
              ) : null}
              <div className="min-w-0 flex-1">{itemSelectorEl}</div>
            </div>

            {supportsDates ? (
              <div className="flex items-start gap-3">
                <RowLabel className="mt-1.5">
                  {t("attendees.items.datesLabel")}
                </RowLabel>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <EventDateSelectorMulti
                    dates={item?.dates ?? []}
                    ranges={ranges}
                    disabled={busy}
                    value={dateIds}
                    onChange={handleDatesChange}
                  />
                  {item && item.dates.length > 1 ? (
                    <span className="text-[10.5px] text-text-3">
                      {t("attendees.items.dateChooseHint")}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Quantity — exactly one model visible at a time. */}
            {item ? (
              perDateActive ? (
                <div className="flex items-start gap-3">
                  <RowLabel className="mt-1">
                    {t("attendees.items.quantityPerDate")}
                  </RowLabel>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <AssignmentDateQuantities
                      dates={selectedDateOptions}
                      uniformQuantity={quantity}
                      value={perDateQuantities}
                      onChange={setPerDateQuantities}
                      disabled={busy}
                    />
                    <ModeLink onClick={disablePerDate} disabled={busy}>
                      {t("attendees.items.useSameForAllDates")}
                    </ModeLink>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <RowLabel>{t("attendees.items.quantityLabel")}</RowLabel>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                    {stepperEl}
                    {dateIds.length > 1 ? (
                      <div className="ml-auto flex items-center gap-2 text-[11px] text-text-3">
                        <span>{t("attendees.items.appliesEachDate")}</span>
                        <ModeLink onClick={enablePerDate} disabled={busy}>
                          {t("attendees.items.useDifferentPerDate")}
                        </ModeLink>
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            ) : null}

            {currentValid ? (
              <AssignmentSummary
                itemName={item?.name ?? ""}
                entries={previewEntries}
                overflow={previewOverflow}
                total={currentCopies}
                requiresReview={newCopyStatus === "PENDING"}
              />
            ) : null}

            {/* Small secondary action — not a primary dropzone. */}
            {item ? (
              <button
                type="button"
                disabled={busy || !currentValid}
                onClick={addToDraft}
                className="flex w-fit items-center gap-1 text-[12px] text-brand transition-colors hover:text-brand-hover disabled:opacity-50"
              >
                <PlusIcon className="size-3.5" aria-hidden />
                {t("attendees.items.addAnotherItem")}
              </button>
            ) : null}

            {drafts.length > 0 ? (
              <div className="flex flex-col gap-2 border-border-1 border-t pt-3">
                <span className="font-medium text-[11px] text-text-3 uppercase tracking-wide">
                  {t("attendees.items.assignmentsToAdd")} · {drafts.length}
                </span>
                <AssignmentDraftList
                  entries={drafts}
                  onEdit={editDraft}
                  onRemove={(id) =>
                    setDrafts((current) =>
                      current.filter((draft) => draft.id !== id),
                    )
                  }
                />
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-text-2">
            {t("attendees.items.noEligibleItems")}
          </p>
        )}
      </div>

      <AssignmentActions
        className="border-border-1 border-t p-3"
        busy={busy}
        cancel={{
          label: t("attendees.items.cancel"),
          onClick: () => onOpenChange(false),
        }}
        secondary={
          canApprove
            ? {
                label: assignmentCountLabel(
                  totalCopies,
                  t("attendees.items.assignApproveCount", {
                    count: totalCopies,
                  }),
                  t("attendees.items.assignApprove"),
                ),
                onClick: () => assign("saveAndApproveNew"),
                disabled: totalCopies === 0,
              }
            : undefined
        }
        primary={{
          label: assignmentCountLabel(
            totalCopies,
            t("attendees.items.assignItemsCount", { count: totalCopies }),
            t("attendees.items.assignItems"),
          ),
          onClick: () => assign("save"),
          disabled: totalCopies === 0,
        }}
      />
    </ResponsiveModal>
  );
};
