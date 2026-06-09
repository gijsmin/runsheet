import { useTranslation } from "@runsheet/i18n";
import {
  Avatar,
  AvatarFallback,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { cn } from "@runsheet/ui/lib/utils";
import { InfoIcon, PlusIcon } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import { AssignedItemStatusDot } from "@/modules/attendees/components/assigned-items/assigned-item-status";
import { EventDateSelectorSingle } from "@/modules/attendees/components/assigned-items/event-date-selector";
import { ItemSelector } from "@/modules/attendees/components/assigned-items/item-selector";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import { formatShortDate } from "@/modules/attendees/lib/assigned-items-display";
import type {
  AssignSpec,
  NewCopyStatus,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import { resolveNewCopyStatus } from "@/modules/attendees/lib/assigned-items-orchestration";
import type {
  AssignableItemOption,
  AssignedItemGroupRow,
  AssignedItemVariant,
} from "@/modules/attendees/lib/assigned-items-types";

type VariantEditState = {
  value: number;
  saving: boolean;
  error?: string | null | undefined;
};

const FieldLabel = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) => (
  <span className={cn("text-or font-medium uppercase text-text-3", className)}>
    {children}
  </span>
);

/** Right-side drawer for assigning one item allocation with existing API input. */
export const AssignItemsSheet = ({
  open,
  onOpenChange,
  attendeeName,
  attendeeDisplayId,
  eligibleItems,
  existingGroups,
  initialItemId,
  approvalEnabled,
  canApprove,
  busy = false,
  onAssign,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  attendeeName: string;
  attendeeDisplayId?: string | undefined;
  eligibleItems: readonly AssignableItemOption[];
  existingGroups: readonly AssignedItemGroupRow[];
  initialItemId?: string | null | undefined;
  approvalEnabled: boolean;
  canApprove: boolean;
  busy?: boolean | undefined;
  onAssign: (specs: AssignSpec[]) => void;
}) => {
  const t = useTranslation();
  const defaultStatus = resolveNewCopyStatus("save", approvalEnabled);
  const [item, setItem] = useState<AssignableItemOption | null>(null);
  const [eventDateId, setEventDateId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<NewCopyStatus>(defaultStatus);
  const initialItem = useMemo(
    () =>
      initialItemId
        ? (eligibleItems.find((option) => option.id === initialItemId) ?? null)
        : null,
    [eligibleItems, initialItemId],
  );
  const existingGroup = item
    ? existingGroups.find((group) => group.item.id === item.id)
    : null;

  const reset = useCallback(() => {
    setItem(initialItem);
    setEventDateId(null);
    setQuantity(1);
    setStatus(defaultStatus);
  }, [defaultStatus, initialItem]);

  useEffect(() => {
    if (open) reset();
  }, [open, reset]);

  const selectedDateState = useMemo(() => {
    if (!item?.supportsDates) return null;
    if (eventDateId) return eventDateId;
    return item.dates.length === 1 ? (item.dates[0]?.id ?? null) : null;
  }, [item, eventDateId]);

  const canSubmit =
    item !== null &&
    quantity > 0 &&
    (!item.supportsDates || selectedDateState !== null);

  const submit = () => {
    if (!item || !canSubmit) return;
    onAssign([
      {
        itemId: item.id,
        eventDateId: item.supportsDates ? selectedDateState : null,
        quantity,
        status,
      },
    ]);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[520px]">
        <SheetHeader className="border-border-1 border-b px-5 py-4 pr-12">
          <SheetTitle className="text-base">
            {t("attendees.items.assignItem")}
          </SheetTitle>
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
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          <div className="grid gap-1.5">
            <FieldLabel>{t("attendees.items.itemLabel")}</FieldLabel>
            <ItemSelector
              variant="rich"
              items={eligibleItems}
              value={item}
              disabled={busy}
              onChange={(next) => {
                setItem(next);
                setEventDateId(null);
              }}
            />
          </div>

          {existingGroup ? (
            <div className="flex items-start gap-2.5 rounded-md border border-status-yellow-border bg-status-yellow-soft px-3 py-2.5 text-status-yellow-fg text-xs">
              <InfoIcon className="mt-px size-3.5 shrink-0" aria-hidden />
              <span>
                {t("attendees.items.existingAllocationWarning", {
                  name: existingGroup.item.name,
                })}
              </span>
            </div>
          ) : null}

          {item?.supportsDates ? (
            <div className="grid gap-1.5">
              <FieldLabel>{t("attendees.items.dateFieldLabel")}</FieldLabel>
              <EventDateSelectorSingle
                dates={item.dates}
                disabled={busy}
                value={selectedDateState}
                onChange={setEventDateId}
              />
            </div>
          ) : item ? (
            <div className="flex items-center gap-2 text-sm text-text-3">
              <InfoIcon className="size-3.5 shrink-0" aria-hidden />
              {t("attendees.items.coversAllDays")}
            </div>
          ) : null}

          {item ? (
            <>
              <div className="grid gap-1.5">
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
              <div className="grid gap-1.5">
                <FieldLabel>{t("attendees.items.initialStatus")}</FieldLabel>
                <div className="flex flex-wrap gap-1.5">
                  <StatusChoice
                    active={status === "PENDING"}
                    onClick={() => setStatus("PENDING")}
                  >
                    {t("attendees.items.status.pending")}
                  </StatusChoice>
                  {canApprove ? (
                    <StatusChoice
                      active={status === "APPROVED"}
                      onClick={() => setStatus("APPROVED")}
                    >
                      {t("attendees.items.status.approved")}
                    </StatusChoice>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </div>

        <SheetFooter className="border-border-1 border-t px-5 py-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {t("attendees.items.cancel")}
          </Button>
          <Button type="button" disabled={!canSubmit || busy} onClick={submit}>
            <PlusIcon data-icon="inline-start" aria-hidden />
            {quantity === 1
              ? t("attendees.items.assignItemSingular", { count: quantity })
              : t("attendees.items.assignItemsCount", { count: quantity })}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

/** Right-side drawer for editing every variant in one item group. */
export const EditItemAllocationsSheet = ({
  group,
  open,
  onOpenChange,
  variantStates,
  onQuantityChange,
}: {
  group: AssignedItemGroupRow | null;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  variantStates: ReadonlyMap<string, VariantEditState>;
  onQuantityChange: (variant: AssignedItemVariant, quantity: number) => void;
}) => {
  const t = useTranslation();
  if (!group) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[620px]">
        <SheetHeader className="border-border-1 border-b px-5 py-4 pr-12">
          <SheetTitle className="text-base">
            {t("attendees.items.allocationsTitle", { name: group.item.name })}
          </SheetTitle>
          <p className="text-sm text-text-3">
            {t("attendees.items.groupAssignedSummary", {
              count: group.totalAssigned,
            })}
          </p>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <VariantEditorList
            group={group}
            variantStates={variantStates}
            onQuantityChange={onQuantityChange}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
};

/** Right-side drawer for item details and raw current assignment records. */
export const AssignedItemDetailsSheet = ({
  group,
  open,
  onOpenChange,
  timezone,
}: {
  group: AssignedItemGroupRow | null;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  timezone: string;
}) => {
  const t = useTranslation();
  if (!group) return null;

  const recordContexts = new Map<string, string>();
  for (const variant of group.variants) {
    for (const record of variant.records) {
      recordContexts.set(record.id, variant.contextLabel);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[620px]">
        <SheetHeader className="border-border-1 border-b px-5 py-4 pr-12">
          <div className="flex items-start gap-3">
            <AssignedItemGlyph
              icon={group.item.icon}
              color={group.item.color}
              size={30}
            />
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-base">{group.item.name}</SheetTitle>
              <p className="mt-0.5 text-sm text-text-3">
                {[group.item.category, group.item.description]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <section className="space-y-2">
            <h3 className="text-or font-semibold text-text-3 uppercase">
              {t("attendees.items.currentVariants")}
            </h3>
            <VariantReadOnlyList group={group} />
          </section>
          <section className="space-y-2">
            <h3 className="text-or font-semibold text-text-3 uppercase">
              {t("attendees.items.assignmentRecords")}
            </h3>
            <div className="overflow-hidden rounded-md border border-border-1">
              {group.records.map((record) => (
                <div
                  key={record.id}
                  className="grid gap-1 border-border-1 border-b px-3 py-2.5 last:border-b-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[11px] text-text-3">
                      {record.id}
                    </span>
                    <AssignedItemStatusDot status={record.status} />
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-3">
                    {recordContexts.get(record.id) ? (
                      <span>{recordContexts.get(record.id)}</span>
                    ) : null}
                    <span>
                      {t("attendees.items.assignedAt", {
                        date: formatShortDate(record.createdAt, timezone),
                      })}
                    </span>
                    {record.assignedByName ? (
                      <span>
                        {t("attendees.items.subline.byName", {
                          name: record.assignedByName,
                        })}
                      </span>
                    ) : null}
                    {record.updatedAt ? (
                      <span>
                        {t("attendees.items.updatedAt", {
                          date: formatShortDate(record.updatedAt, timezone),
                        })}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
};

const StatusChoice = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={cn(
      "inline-flex h-7 items-center rounded-full border px-3 font-medium text-xs",
      active
        ? "border-foreground bg-foreground text-background"
        : "border-border-2 bg-background text-text-2 hover:bg-hover",
    )}
  >
    {children}
  </button>
);

const VariantEditorList = ({
  group,
  variantStates,
  onQuantityChange,
}: {
  group: AssignedItemGroupRow;
  variantStates: ReadonlyMap<string, VariantEditState>;
  onQuantityChange: (variant: AssignedItemVariant, quantity: number) => void;
}) => (
  <div className="overflow-hidden rounded-md border border-border-1">
    {group.contexts.map((context) => (
      <div
        key={context.key}
        className="border-border-1 border-b last:border-b-0"
      >
        <div className="bg-surface-2 px-3 py-2 font-medium text-text-2 text-xs">
          {context.contextLabel}
        </div>
        {context.variants.map((variant) => {
          const state = variantStates.get(variant.key);
          const value = state?.value ?? variant.quantity;
          return (
            <div
              key={variant.key}
              className="grid gap-2 border-border-1 border-t px-3 py-2.5 sm:grid-cols-[1fr_auto_auto] sm:items-center"
            >
              <AssignedItemStatusDot status={variant.status} />
              <QuantityStepper
                value={value}
                min={variant.issued}
                disabled={!variant.editable || state?.saving}
                size="sm"
                className="w-[6.5rem]"
                onChange={(next) => onQuantityChange(variant, next)}
              />
              <VariantStateText state={state} />
            </div>
          );
        })}
      </div>
    ))}
  </div>
);

const VariantReadOnlyList = ({ group }: { group: AssignedItemGroupRow }) => (
  <div className="overflow-hidden rounded-md border border-border-1">
    {group.contexts.map((context) => (
      <div
        key={context.key}
        className="border-border-1 border-b last:border-b-0"
      >
        <div className="bg-surface-2 px-3 py-2 font-medium text-text-2 text-xs">
          {context.contextLabel}
        </div>
        {context.variants.map((variant) => (
          <div
            key={variant.key}
            className="flex items-center justify-between gap-3 border-border-1 border-t px-3 py-2.5"
          >
            <AssignedItemStatusDot status={variant.status} />
            <span className="font-medium text-foreground text-sm tabular-nums">
              {variant.quantity}
            </span>
          </div>
        ))}
      </div>
    ))}
  </div>
);

const VariantStateText = ({
  state,
}: {
  state?: VariantEditState | undefined;
}) => {
  const t = useTranslation();
  if (state?.saving) {
    return (
      <span className="text-[11px] text-text-3">
        {t("attendees.items.saving")}
      </span>
    );
  }
  if (state?.error) {
    return (
      <span className="max-w-52 text-[11px] text-status-red-fg">
        {state.error}
      </span>
    );
  }
  return <span className="hidden sm:block" aria-hidden />;
};
