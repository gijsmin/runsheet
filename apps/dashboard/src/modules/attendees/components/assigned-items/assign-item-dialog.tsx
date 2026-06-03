import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PlusIcon } from "lucide-react";
import { useRef, useState } from "react";
import { EventDateSelectorMulti } from "@/modules/attendees/components/assigned-items/event-date-selector";
import { ItemSelector } from "@/modules/attendees/components/assigned-items/item-selector";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import {
  type AssignmentDraftEntry,
  AssignmentDraftList,
} from "@/modules/attendees/components/assigned-items/assignment-draft-list";
import { ResponsiveModal } from "@/modules/attendees/components/assigned-items/responsive-modal";
import { MULTI_DATE_PREVIEW_CAP } from "@/modules/attendees/lib/assigned-items-constants";
import {
  type AssignSpec,
  resolveNewCopyStatus,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import type {
  AssignableItemOption,
  EventDateRangeOption,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Assign flow (single-date, multi-date, many-dates, and multiple-item drafts).
 * Quantity applies per selected date; each item × date is a separate draft and
 * a separate assign call upstream. Matches `items-tab.assign.*`.
 */
export const AssignItemDialog = ({
  open,
  onOpenChange,
  attendeeName,
  attendeeDisplayId,
  eligibleItems,
  ranges,
  approvalEnabled,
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
  busy?: boolean | undefined;
  onAssign: (specs: AssignSpec[]) => void;
}) => {
  const t = useTranslation();
  const draftId = useRef(0);

  const [item, setItem] = useState<AssignableItemOption | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [dateIds, setDateIds] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<AssignmentDraftEntry[]>([]);

  const reset = () => {
    setItem(null);
    setQuantity(1);
    setDateIds([]);
    setDrafts([]);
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

  const currentValid =
    item !== null &&
    quantity > 0 &&
    (!supportsDates || effectiveDateIds.length > 0);
  const currentCopies = currentValid ? quantity * effectiveDateIds.length : 0;
  const draftCopies = drafts.reduce((sum, entry) => sum + entry.quantity, 0);
  const totalCopies = draftCopies + currentCopies;
  const newCopyStatus = resolveNewCopyStatus("save", approvalEnabled);

  const previewDates = effectiveDateIds.slice(0, MULTI_DATE_PREVIEW_CAP);
  const previewOverflow = effectiveDateIds.length - previewDates.length;

  const addToDraft = () => {
    if (!item || !currentValid) return;
    const base = draftId.current;
    draftId.current += effectiveDateIds.length;
    const next = effectiveDateIds.map<AssignmentDraftEntry>((id, index) => ({
      id: `draft-${base + index + 1}`,
      item,
      eventDateId: id,
      eventDateLabel: dateLabelOf(id),
      quantity,
    }));
    setDrafts((current) => [...current, ...next]);
    setItem(null);
    setQuantity(1);
    setDateIds([]);
  };

  const editDraft = (entry: AssignmentDraftEntry) => {
    setDrafts((current) => current.filter((draft) => draft.id !== entry.id));
    setItem(entry.item);
    setQuantity(entry.quantity);
    setDateIds(entry.eventDateId ? [entry.eventDateId] : []);
  };

  const assign = () => {
    const specs: AssignSpec[] = drafts.map((entry) => ({
      itemId: entry.item.id,
      eventDateId: entry.eventDateId,
      quantity: entry.quantity,
      status: newCopyStatus,
    }));
    if (item && currentValid) {
      for (const id of effectiveDateIds) {
        specs.push({
          itemId: item.id,
          eventDateId: id,
          quantity,
          status: newCopyStatus,
        });
      }
    }
    if (specs.length > 0) onAssign(specs);
  };

  const hasItems = eligibleItems.length > 0;

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) reset();
      }}
      ariaTitle={t("attendees.items.assignItem")}
      className="sm:max-w-[480px]"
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
            <ItemSelector
              items={eligibleItems}
              value={item}
              disabled={busy}
              onChange={(next) => {
                setItem(next);
                setDateIds([]);
              }}
            />

            <div className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-4 gap-y-3">
              <span className="text-[11px] text-text-3">
                {t("attendees.items.assignmentLabel")}
              </span>
              <div>
                <QuantityStepper
                  value={quantity}
                  min={1}
                  onChange={setQuantity}
                  disabled={busy || !item}
                />
              </div>

              {supportsDates ? (
                <>
                  <span className="self-start pt-1.5 text-[11px] text-text-3">
                    {t("attendees.items.dateFieldLabel")}
                  </span>
                  <EventDateSelectorMulti
                    dates={item?.dates ?? []}
                    ranges={ranges}
                    disabled={busy}
                    value={dateIds}
                    onChange={setDateIds}
                  />
                </>
              ) : null}
            </div>

            {currentValid ? (
              <AssignPreview
                itemName={item?.name ?? ""}
                quantity={quantity}
                dateLabels={previewDates.map(dateLabelOf)}
                overflow={previewOverflow}
                perDate={supportsDates && dateIds.length > 1 ? quantity : null}
                total={currentCopies}
                requiresReview={newCopyStatus === "PENDING"}
              />
            ) : null}

            <div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy || !currentValid}
                onClick={addToDraft}
                className="text-brand hover:text-brand-hover"
              >
                <PlusIcon className="size-3.5" aria-hidden />
                {t("attendees.items.addToDraft")}
              </Button>
            </div>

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

      <div className="flex items-center justify-end gap-2 border-border-1 border-t p-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onOpenChange(false)}
        >
          {t("attendees.items.cancel")}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={busy || totalCopies === 0}
          onClick={assign}
        >
          {t("attendees.items.assignItemsCount", { count: totalCopies })}
        </Button>
      </div>
    </ResponsiveModal>
  );
};

const AssignPreview = ({
  itemName,
  quantity,
  dateLabels,
  overflow,
  perDate,
  total,
  requiresReview,
}: {
  itemName: string;
  quantity: number;
  dateLabels: readonly (string | null)[];
  overflow: number;
  perDate: number | null;
  total: number;
  requiresReview: boolean;
}) => {
  const t = useTranslation();
  return (
    <div className="rounded-lg border border-border-2 bg-surface-2 p-2.5">
      <ul className="flex flex-col gap-1">
        {dateLabels.map((label, index) => (
          <li
            key={label ?? `no-date-${index}`}
            className="flex items-center gap-1.5 text-[12px] text-text-2"
          >
            <span className="tabular-nums">{quantity}×</span>
            <span className="font-medium text-foreground">{itemName}</span>
            {label ? (
              <>
                <span className="text-text-4" aria-hidden>
                  ·
                </span>
                <span>{label}</span>
              </>
            ) : null}
          </li>
        ))}
        {overflow > 0 ? (
          <li className="text-[11px] text-text-3">
            {t("attendees.items.previewMore", { count: overflow })}
          </li>
        ) : null}
      </ul>
      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-text-3">
        {perDate !== null ? (
          <span>{t("attendees.items.perDateSummary", { perDate, total })}</span>
        ) : null}
        {requiresReview ? (
          <span className="text-status-yellow-fg">
            {t("attendees.items.requiresReview")}
          </span>
        ) : null}
      </div>
    </div>
  );
};
