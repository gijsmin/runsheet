import { useTranslation } from "@runsheet/i18n";
import {
  Avatar,
  AvatarFallback,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { cn } from "@runsheet/ui/lib/utils";
import { InfoIcon, SlidersHorizontalIcon, Undo2Icon } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { AssignmentActions } from "@/modules/attendees/components/assigned-items/assignment-actions";
import { AssignmentDateQuantities } from "@/modules/attendees/components/assigned-items/assignment-date-quantities";
import { EventDateSelectorMulti } from "@/modules/attendees/components/assigned-items/event-date-selector";
import { ItemSelector } from "@/modules/attendees/components/assigned-items/item-selector";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import { ResponsiveModal } from "@/modules/attendees/components/assigned-items/responsive-modal";
import {
  type AssignItemSelection,
  buildAssignSpecs,
  computeAssignCount,
  deriveUniformFromPerDate,
  isPerDateActive,
  loneDateId,
  seedPerDate,
  selectionSupportsDates,
  syncPerDate,
} from "@/modules/attendees/lib/assign-item-model";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import { resolveNewCopyStatus } from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Small uppercase field label above each composer section — the same idiom as
 * the create-attendee pane and the inline edit form (`text-or`, tracked, muted).
 */
const FieldLabel = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) => (
  <span
    className={cn(
      "text-or font-medium uppercase tracking-[0.06em] text-text-3",
      className,
    )}
  >
    {children}
  </span>
);

/** Quiet brand-colored text action (mode switches). */
const QuietLink = ({
  icon,
  onClick,
  disabled,
  children,
}: {
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean | undefined;
  children: ReactNode;
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="flex w-fit items-center gap-1.5 font-medium text-brand text-sm transition-colors hover:text-brand-hover disabled:opacity-50"
  >
    {icon}
    {children}
  </button>
);

/**
 * Single-item assign dialog (centered Dialog on desktop, bottom Sheet on
 * mobile). One invocation assigns one item configuration: pick an item, set a
 * uniform or per-date quantity, and pick dates when the item is date-specific.
 * The pending-vs-approved start status is resolved from `approvalEnabled`; each
 * `item × date` becomes its own `assignItem` spec (no API change). Count/spec
 * derivations live in `assign-item-model.ts`.
 */
export const AssignItemDialog = ({
  open,
  onOpenChange,
  attendeeName,
  attendeeDisplayId,
  eligibleItems,
  approvalEnabled,
  busy = false,
  onAssign,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  attendeeName: string;
  attendeeDisplayId?: string | undefined;
  eligibleItems: readonly AssignableItemOption[];
  approvalEnabled: boolean;
  busy?: boolean | undefined;
  onAssign: (specs: AssignSpec[]) => void;
}) => {
  const t = useTranslation();

  const [item, setItem] = useState<AssignableItemOption | null>(null);
  const [dateIds, setDateIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [perDateMode, setPerDateMode] = useState(false);
  const [perDateQuantities, setPerDateQuantities] = useState<
    Record<string, number>
  >({});

  const reset = () => {
    setItem(null);
    setDateIds([]);
    setQuantity(1);
    setPerDateMode(false);
    setPerDateQuantities({});
  };

  // Selecting a different item clears its date-specific state.
  const selectItem = (next: AssignableItemOption | null) => {
    setItem(next);
    setDateIds([]);
    setPerDateMode(false);
    setPerDateQuantities({});
  };

  // Keep the per-date map in sync with the selection while per-date mode is on.
  const handleDatesChange = (nextIds: string[]) => {
    setDateIds(nextIds);
    if (perDateMode) {
      setPerDateQuantities((current) =>
        syncPerDate(nextIds, current, quantity),
      );
    }
  };

  const enablePerDate = () => {
    setPerDateQuantities(seedPerDate(dateIds, quantity));
    setPerDateMode(true);
  };
  const disablePerDate = () => {
    setQuantity(deriveUniformFromPerDate(dateIds, perDateQuantities, quantity));
    setPerDateMode(false);
  };

  const selection: AssignItemSelection = {
    item,
    dateIds,
    quantity,
    perDateMode,
    perDateQuantities,
  };

  const supportsDates = selectionSupportsDates(item);
  const lone = loneDateId(item);
  const hasMultipleDates = Boolean(
    item && supportsDates && !lone && item.dates.length > 1,
  );
  const perDateActive = isPerDateActive(selection);
  const assignCount = computeAssignCount(selection);

  const selectedDateOptions =
    item && supportsDates
      ? item.dates
          .filter((date) => dateIds.includes(date.id))
          .map((date) => ({
            id: date.id,
            label: date.label,
            weekday: date.weekday ?? null,
            dayLabel: date.dayLabel ?? null,
          }))
      : [];

  const assign = () => {
    const status = resolveNewCopyStatus("save", approvalEnabled);
    const specs = buildAssignSpecs(selection, status);
    if (specs.length > 0) onAssign(specs);
  };

  const primaryLabel =
    assignCount <= 0
      ? t("attendees.items.assignItems")
      : assignCount === 1
        ? t("attendees.items.assignItemSingular", { count: assignCount })
        : t("attendees.items.assignItemsCount", { count: assignCount });

  const datesSection = (
    <div className="flex flex-col gap-2">
      <FieldLabel>{t("attendees.items.datesLabel")}</FieldLabel>
      <EventDateSelectorMulti
        dates={item?.dates ?? []}
        disabled={busy}
        value={dateIds}
        onChange={handleDatesChange}
      />
    </div>
  );

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) reset();
      }}
      ariaTitle={t("attendees.items.assignItem")}
      desktopQuery="(min-width: 640px)"
      className="sm:max-w-[600px]"
    >
      <div className="flex flex-col gap-1.5 border-border-1 border-b px-5 py-4 pr-12">
        <h2 className="font-semibold text-base text-foreground leading-tight">
          {t("attendees.items.assignItem")}
        </h2>
        <div className="flex items-center gap-2 text-sm">
          <Avatar size="xs">
            <AvatarFallback
              className="font-semibold text-[10px]"
              style={{ backgroundColor: "#F2D8A7", color: "#6B4307" }}
            >
              {getAvatarInitials(attendeeName)}
            </AvatarFallback>
          </Avatar>
          <span className="text-text-2">{attendeeName}</span>
          {attendeeDisplayId ? (
            <>
              <span className="text-text-4" aria-hidden>
                ·
              </span>
              <span className="font-mono text-text-3 text-xs">
                {attendeeDisplayId}
              </span>
            </>
          ) : null}
        </div>
      </div>

      <div className="flex max-h-[75vh] flex-col gap-4 overflow-y-auto px-5 py-4">
        {/* Item */}
        <div className="flex flex-col gap-1.5">
          <FieldLabel>{t("attendees.items.itemLabel")}</FieldLabel>
          <ItemSelector
            variant="rich"
            items={eligibleItems}
            value={item}
            disabled={busy}
            onChange={selectItem}
          />
        </div>

        {/* Empty zero-state hint */}
        {item === null ? (
          <div className="flex items-start gap-2.5 rounded-lg border border-border-2 border-dashed bg-surface-2 px-4 py-3.5 text-sm text-text-3">
            <InfoIcon className="mt-px size-4 shrink-0" aria-hidden />
            <span>{t("attendees.items.chooseItemHint")}</span>
          </div>
        ) : null}

        {/* No-date item: helper + uniform quantity, no date controls. */}
        {item && !supportsDates ? (
          <>
            <div className="flex items-center gap-2 text-sm text-text-3">
              <InfoIcon className="size-3.5 shrink-0" aria-hidden />
              {t("attendees.items.coversAllDays")}
            </div>
            <div className="flex flex-col gap-1.5">
              <FieldLabel>{t("attendees.items.quantityLabel")}</FieldLabel>
              <QuantityStepper
                value={quantity}
                min={1}
                onChange={setQuantity}
                disabled={busy}
                size="sm"
                className="w-[7.5rem]"
              />
            </div>
          </>
        ) : null}

        {/* Date-specific item */}
        {item && supportsDates ? (
          perDateActive ? (
            <>
              {datesSection}
              <div className="flex flex-col gap-2.5">
                <FieldLabel>{t("attendees.items.quantityPerDate")}</FieldLabel>
                <AssignmentDateQuantities
                  dates={selectedDateOptions}
                  uniformQuantity={quantity}
                  value={perDateQuantities}
                  onChange={setPerDateQuantities}
                  disabled={busy}
                />
                <QuietLink
                  icon={<Undo2Icon className="size-3.5" aria-hidden />}
                  onClick={disablePerDate}
                  disabled={busy}
                >
                  {t("attendees.items.useSameForAllDates")}
                </QuietLink>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline gap-1.5">
                  <FieldLabel>{t("attendees.items.quantityLabel")}</FieldLabel>
                  {hasMultipleDates ? (
                    <span className="text-or text-text-3">
                      · {t("attendees.items.appliesEachDateSuffix")}
                    </span>
                  ) : null}
                </div>
                <QuantityStepper
                  value={quantity}
                  min={1}
                  onChange={setQuantity}
                  disabled={busy}
                  size="sm"
                  className="w-[7.5rem]"
                />
              </div>
              {datesSection}
              {hasMultipleDates && dateIds.length >= 1 ? (
                <div className="text-sm text-text-3">
                  <span className="font-semibold text-foreground tabular-nums">
                    {quantity}
                  </span>{" "}
                  {t("attendees.items.mathEach")}{" "}
                  <span className="text-text-4">·</span>{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {dateIds.length}
                  </span>{" "}
                  {t("attendees.items.mathDates")}{" "}
                  <span className="text-text-4">=</span>{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {assignCount}
                  </span>{" "}
                  {t("attendees.items.mathTotal")}
                </div>
              ) : null}
              {hasMultipleDates && dateIds.length > 1 ? (
                <QuietLink
                  icon={
                    <SlidersHorizontalIcon className="size-3.5" aria-hidden />
                  }
                  onClick={enablePerDate}
                  disabled={busy}
                >
                  {t("attendees.items.setQuantityPerDate")}
                </QuietLink>
              ) : null}
            </>
          )
        ) : null}
      </div>

      <AssignmentActions
        className="border-border-1 border-t px-5 py-3.5"
        busy={busy}
        cancel={{
          label: t("attendees.items.cancel"),
          onClick: () => onOpenChange(false),
        }}
        primary={{
          label: primaryLabel,
          onClick: assign,
          disabled: assignCount === 0,
        }}
      />
    </ResponsiveModal>
  );
};
