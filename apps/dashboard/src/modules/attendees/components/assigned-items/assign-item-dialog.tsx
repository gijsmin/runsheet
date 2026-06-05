import { useTranslation } from "@runsheet/i18n";
import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, PlusIcon } from "lucide-react";
import { useRef, useState } from "react";
import {
  AssignmentActions,
  assignmentCountLabel,
} from "@/modules/attendees/components/assigned-items/assignment-actions";
import { AssignmentDateQuantities } from "@/modules/attendees/components/assigned-items/assignment-date-quantities";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import {
  type AssignmentDraftEntry,
  AssignmentDraftList,
} from "@/modules/attendees/components/assigned-items/assignment-draft-list";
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

/**
 * Assign flow (single-date, multi-date, many-dates, and multiple-item drafts).
 * A uniform quantity applies to every selected date by default; an optional
 * "Customize quantities per date" reveals a per-date quantity for each selected
 * date. Each item × date is a separate draft and a separate assign call upstream
 * (one `assignItem` call per spec, carrying its own quantity). Matches
 * `items-tab.assign.*`.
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
  const isMobile = !useMediaQuery(WORKSPACE_DESKTOP_QUERY);
  const draftId = useRef(0);

  const [item, setItem] = useState<AssignableItemOption | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [dateIds, setDateIds] = useState<string[]>([]);
  const [customizePerDate, setCustomizePerDate] = useState(false);
  const [perDateQuantities, setPerDateQuantities] = useState<
    Record<string, number>
  >({});
  const [drafts, setDrafts] = useState<AssignmentDraftEntry[]>([]);

  const reset = () => {
    setItem(null);
    setQuantity(1);
    setDateIds([]);
    setCustomizePerDate(false);
    setPerDateQuantities({});
    setDrafts([]);
  };
  // Selecting a different item resets its date-specific state.
  const selectItem = (next: AssignableItemOption | null) => {
    setItem(next);
    setDateIds([]);
    setCustomizePerDate(false);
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

  // Per-date customization only applies when more than one date is selected.
  const perDateActive = customizePerDate && dateIds.length > 1;
  const quantityFor = (id: string | null): number =>
    perDateActive && id !== null
      ? (perDateQuantities[id] ?? quantity)
      : quantity;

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
    setCustomizePerDate(false);
    setPerDateQuantities({});
  };

  const editDraft = (entry: AssignmentDraftEntry) => {
    setDrafts((current) => current.filter((draft) => draft.id !== entry.id));
    setItem(entry.item);
    setQuantity(entry.quantity);
    setDateIds(entry.eventDateId ? [entry.eventDateId] : []);
    setCustomizePerDate(false);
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

      <div className="flex max-h-[60vh] flex-col gap-3.5 overflow-y-auto p-4">
        {hasItems ? (
          <>
            {item ? (
              <div className="flex items-center gap-2.5">
                <AssignedItemGlyph
                  icon={item.icon}
                  color={item.color}
                  size={26}
                />
                <span className="font-medium text-foreground text-sm">
                  {item.name}
                </span>
              </div>
            ) : null}

            {/* Full-width: quantity + item selector share the row, no label gutter. */}
            <div
              className={
                isMobile
                  ? "flex flex-col items-stretch gap-2"
                  : "flex items-center gap-2"
              }
            >
              {isMobile ? (
                <>
                  <div className="w-full">{itemSelectorEl}</div>
                  {stepperEl}
                </>
              ) : (
                <>
                  {stepperEl}
                  <div className="min-w-0 flex-1">{itemSelectorEl}</div>
                </>
              )}
            </div>

            {supportsDates ? (
              <div className="grid gap-1.5">
                <span className="text-[11px] text-text-3">
                  {t("attendees.items.dateFieldLabel")}
                </span>
                <EventDateSelectorMulti
                  dates={item?.dates ?? []}
                  ranges={ranges}
                  disabled={busy}
                  value={dateIds}
                  onChange={setDateIds}
                />
                {item && item.dates.length > 1 ? (
                  <span className="text-[10.5px] text-text-3">
                    {t("attendees.items.dateChooseHint")}
                  </span>
                ) : null}
                {dateIds.length > 1 ? (
                  <AssignmentDateQuantities
                    dates={selectedDateOptions}
                    uniformQuantity={quantity}
                    value={perDateQuantities}
                    customized={customizePerDate}
                    onCustomizedChange={setCustomizePerDate}
                    onChange={setPerDateQuantities}
                    disabled={busy}
                  />
                ) : null}
              </div>
            ) : null}

            {currentValid ? (
              <AssignPreview
                itemName={item?.name ?? ""}
                entries={previewEntries}
                overflow={previewOverflow}
                total={currentCopies}
                requiresReview={newCopyStatus === "PENDING"}
              />
            ) : null}

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy || !currentValid}
              onClick={addToDraft}
              className={cn(
                "text-brand hover:text-brand-hover",
                "w-full justify-center rounded-lg border border-border-3 border-dashed hover:bg-hover",
              )}
            >
              <PlusIcon className="size-3.5" aria-hidden />
              {t("attendees.items.addToDraft")}
            </Button>

            {drafts.length > 0 ? (
              <div className="border-border-1 border-t pt-3">
                <div className="mb-2 flex items-center gap-2 font-medium text-[11px] text-text-3 uppercase tracking-wide">
                  {t("attendees.items.assignmentsToAdd")}
                  <span className="font-mono text-text-3">{drafts.length}</span>
                </div>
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

const AssignPreview = ({
  itemName,
  entries,
  overflow,
  total,
  requiresReview,
}: {
  itemName: string;
  entries: readonly { label: string | null; quantity: number }[];
  overflow: number;
  total: number;
  requiresReview: boolean;
}) => {
  const t = useTranslation();
  const isMulti = entries.length > 1;
  const first = entries[0];
  return (
    <div className="rounded-lg bg-brand-soft px-3 py-2.5 text-brand-soft-fg">
      <div className="flex items-center gap-1.5 font-medium text-[12px]">
        <CheckIcon className="size-3.5 shrink-0" aria-hidden />
        {isMulti ? (
          <span>
            {t("attendees.items.willBeAssignedItem", {
              quantity: total,
              name: itemName,
              suffix: "",
            })}
          </span>
        ) : (
          <span>
            {t("attendees.items.willBeAssignedItem", {
              quantity: first?.quantity ?? 0,
              name: itemName,
              suffix: first?.label ? ` · ${first.label}` : "",
            })}
          </span>
        )}
      </div>

      {isMulti ? (
        <ul className="mt-1.5 flex flex-col gap-1">
          {entries.map((entry, index) => (
            <li
              key={entry.label ?? `no-date-${index}`}
              className="flex items-center gap-1.5 text-[12px] text-brand-soft-fg"
            >
              <CheckIcon className="size-3 shrink-0 opacity-80" aria-hidden />
              <span>{entry.label}</span>
              <span className="text-brand-soft-fg/60" aria-hidden>
                ·
              </span>
              <span className="tabular-nums">
                {entry.quantity}× {itemName}
              </span>
            </li>
          ))}
          {overflow > 0 ? (
            <li className="text-[11px] text-brand-soft-fg">
              {t("attendees.items.previewMore", { count: overflow })}
            </li>
          ) : null}
        </ul>
      ) : null}

      {requiresReview ? (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-brand-soft-fg">
          <span className="size-1 rounded-full bg-current" aria-hidden />
          {t("attendees.items.requiresReview")}
        </div>
      ) : null}
    </div>
  );
};
