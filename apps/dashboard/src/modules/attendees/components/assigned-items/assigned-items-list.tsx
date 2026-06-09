import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ChevronRightIcon,
  InfoIcon,
  MoreHorizontalIcon,
  PlusIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import { AssignedItemStatusDot } from "@/modules/attendees/components/assigned-items/assigned-item-status";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import { eligibleCopyIdsForAction } from "@/modules/attendees/lib/assigned-items-approval";
import type {
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
  AssignedItemVariant,
} from "@/modules/attendees/lib/assigned-items-types";

export type AssignedItemRowDensity = "desktop" | "mobile" | "overview";

type VariantEditState = {
  value: number;
  saving: boolean;
  error?: string | null | undefined;
};

/**
 * Renders item-first groups with expandable date/context status rows. Compact
 * group rows are read-only; quantity edits and lifecycle actions live only in
 * the expanded variant rows or edit drawer.
 */
export const AssignedItemsList = ({
  rows,
  capabilities,
  density = "desktop",
  canManage,
  expandedKeys,
  variantStates,
  onToggleGroup,
  onOpenAssign,
  onOpenEditGroup,
  onOpenDetails,
  onVariantQuantityChange,
  onApproveVariant,
  onDeclineVariant,
  onRevokeVariant,
  onRevokeGroup,
}: {
  rows: readonly AssignedItemGroupRow[];
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  density?: AssignedItemRowDensity | undefined;
  canManage: boolean;
  expandedKeys: ReadonlySet<string>;
  variantStates: ReadonlyMap<string, VariantEditState>;
  onToggleGroup: (row: AssignedItemGroupRow) => void;
  onOpenAssign: (row: AssignedItemGroupRow) => void;
  onOpenEditGroup: (row: AssignedItemGroupRow) => void;
  onOpenDetails: (row: AssignedItemGroupRow) => void;
  onVariantQuantityChange: (
    row: AssignedItemGroupRow,
    variant: AssignedItemVariant,
    quantity: number,
  ) => void;
  onApproveVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onDeclineVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onRevokeVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onRevokeGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
}) => (
  <div className="border-border-1 border-t">
    {rows.map((row) => {
      const expanded = expandedKeys.has(row.key);
      return (
        <div key={row.key} data-assigned-item-key={row.key}>
          <AssignedItemGroupRowView
            row={row}
            expanded={expanded}
            density={density}
            canManage={canManage}
            onToggle={() => onToggleGroup(row)}
            onOpenAssign={() => onOpenAssign(row)}
            onOpenEditGroup={() => onOpenEditGroup(row)}
            onOpenDetails={() => onOpenDetails(row)}
            onRevokeAll={
              onRevokeGroup &&
              eligibleCopyIdsForAction(row.records, "revoke").length > 0
                ? () => onRevokeGroup(row)
                : undefined
            }
          />
          {expanded ? (
            <AssignedItemExpandedVariants
              row={row}
              capabilities={capabilities}
              canManage={canManage}
              variantStates={variantStates}
              onVariantQuantityChange={onVariantQuantityChange}
              onApproveVariant={onApproveVariant}
              onDeclineVariant={onDeclineVariant}
              onRevokeVariant={onRevokeVariant}
            />
          ) : null}
        </div>
      );
    })}
  </div>
);

const AssignedItemGroupRowView = ({
  row,
  expanded,
  density,
  canManage,
  onToggle,
  onOpenAssign,
  onOpenEditGroup,
  onOpenDetails,
  onRevokeAll,
}: {
  row: AssignedItemGroupRow;
  expanded: boolean;
  density: AssignedItemRowDensity;
  canManage: boolean;
  onToggle: () => void;
  onOpenAssign: () => void;
  onOpenEditGroup: () => void;
  onOpenDetails: () => void;
  onRevokeAll?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  const isMobile = density === "mobile";
  const description = row.item.description?.trim();
  const contextText =
    row.contextCount === 1
      ? t("attendees.items.oneContext")
      : t("attendees.items.contextCount", { count: row.contextCount });

  return (
    <div
      className={cn(
        "group flex items-center gap-3 border-border-1 border-b px-4 hover:bg-hover",
        isMobile ? "py-3" : "py-2.5",
        row.statusSummary.byStatus.PENDING > 0 && "bg-status-yellow-soft/30",
      )}
    >
      <Button
        type="button"
        variant="ghost"
        onClick={onToggle}
        aria-expanded={expanded}
        className="h-auto min-w-0 flex-1 justify-start gap-3 rounded bg-transparent px-0 py-0 text-left font-normal text-foreground hover:bg-transparent"
      >
        <AssignedItemGlyph
          icon={row.item.icon}
          color={row.item.color}
          size={28}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-foreground text-sm">
            {row.item.name}
          </span>
          <span className="mt-px block truncate text-[11px] text-text-3">
            {[row.item.category, description].filter(Boolean).join(" · ")}
          </span>
          <span className="mt-1 block text-[11px] text-text-3">
            <b className="font-semibold text-text-2 tabular-nums">
              {row.totalAssigned}
            </b>{" "}
            {t("attendees.items.assignedCount")} · {contextText}
          </span>
        </span>
      </Button>

      <div className="flex shrink-0 items-center gap-2">
        <AssignedItemStatusDot status={row.status} />
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onOpenDetails}
          aria-label={t("attendees.items.inspectAria", { name: row.item.name })}
          className="size-7 text-text-3 hover:text-foreground"
        >
          <InfoIcon className="size-4" aria-hidden />
        </Button>
        <GroupActionsMenu
          itemName={row.item.name}
          canManage={canManage}
          onOpenAssign={onOpenAssign}
          onOpenEditGroup={onOpenEditGroup}
          onOpenDetails={onOpenDetails}
          onRevokeAll={onRevokeAll}
        />
        <ChevronRightIcon
          className={cn(
            "size-4 text-text-3 transition-transform",
            expanded && "rotate-90",
          )}
          aria-hidden
        />
      </div>
    </div>
  );
};

const AssignedItemExpandedVariants = ({
  row,
  capabilities,
  canManage,
  variantStates,
  onVariantQuantityChange,
  onApproveVariant,
  onDeclineVariant,
  onRevokeVariant,
}: {
  row: AssignedItemGroupRow;
  capabilities: AssignedItemsCapabilities;
  canManage: boolean;
  variantStates: ReadonlyMap<string, VariantEditState>;
  onVariantQuantityChange: (
    row: AssignedItemGroupRow,
    variant: AssignedItemVariant,
    quantity: number,
  ) => void;
  onApproveVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onDeclineVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onRevokeVariant?: ((variant: AssignedItemVariant) => void) | undefined;
}) => (
  <div className="border-border-1 border-b bg-surface px-4 py-2.5">
    <div className="overflow-hidden rounded-md border border-border-1">
      {row.contexts.map((context) => {
        const matched = row.matchedVariantKeys
          ? context.variants.some((variant) =>
              row.matchedVariantKeys?.includes(variant.key),
            )
          : false;
        return (
          <div
            key={context.key}
            className={cn(
              "border-border-1 border-b last:border-b-0",
              matched && "bg-brand-soft/30",
            )}
          >
            <div className="flex items-center justify-between gap-3 bg-surface-2 px-3 py-2">
              <span className="font-medium text-text-2 text-xs">
                {context.contextLabel}
              </span>
              <span className="text-[11px] text-text-3">
                {context.totalAssigned}
              </span>
            </div>
            {context.variants.map((variant) => (
              <AssignedItemVariantRow
                key={variant.key}
                row={row}
                variant={variant}
                highlighted={row.matchedVariantKeys?.includes(variant.key)}
                issuedVisible={
                  capabilities.issuingEnabled && row.issuedDataAvailable
                }
                canManage={canManage}
                state={variantStates.get(variant.key)}
                onQuantityChange={onVariantQuantityChange}
                onApproveVariant={onApproveVariant}
                onDeclineVariant={onDeclineVariant}
                onRevokeVariant={onRevokeVariant}
              />
            ))}
          </div>
        );
      })}
    </div>
  </div>
);

const AssignedItemVariantRow = ({
  row,
  variant,
  highlighted,
  issuedVisible,
  canManage,
  state,
  onQuantityChange,
  onApproveVariant,
  onDeclineVariant,
  onRevokeVariant,
}: {
  row: AssignedItemGroupRow;
  variant: AssignedItemVariant;
  highlighted?: boolean | undefined;
  issuedVisible: boolean;
  canManage: boolean;
  state?: VariantEditState | undefined;
  onQuantityChange: (
    row: AssignedItemGroupRow,
    variant: AssignedItemVariant,
    quantity: number,
  ) => void;
  onApproveVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onDeclineVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onRevokeVariant?: ((variant: AssignedItemVariant) => void) | undefined;
}) => {
  const t = useTranslation();
  const value = state?.value ?? variant.quantity;
  const destructiveDisabled = state?.saving;
  return (
    <div
      className={cn(
        "grid gap-2 border-border-1 border-t px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-center",
        highlighted && "bg-brand-soft/40",
      )}
    >
      <AssignedItemStatusDot status={variant.status} />
      <div className="flex items-center gap-2">
        {canManage && variant.editable ? (
          <QuantityStepper
            value={value}
            min={variant.issued}
            disabled={state?.saving}
            size="sm"
            className="w-[6.5rem]"
            onChange={(next) => onQuantityChange(row, variant, next)}
          />
        ) : (
          <span className="font-medium text-foreground text-sm tabular-nums">
            {variant.quantity}
          </span>
        )}
        <VariantState state={state} />
      </div>
      {issuedVisible ? (
        <span className="text-[11px] text-text-3">
          {t("attendees.items.issuedCount", { count: variant.issued })}
        </span>
      ) : null}
      <VariantActionsMenu
        variant={variant}
        disabled={destructiveDisabled}
        onApproveVariant={onApproveVariant}
        onDeclineVariant={onDeclineVariant}
        onRevokeVariant={onRevokeVariant}
      />
    </div>
  );
};

const VariantState = ({ state }: { state?: VariantEditState | undefined }) => {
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
      <span className="max-w-60 text-[11px] text-status-red-fg">
        {state.error}
      </span>
    );
  }
  return null;
};

const GroupActionsMenu = ({
  itemName,
  canManage,
  onOpenAssign,
  onOpenEditGroup,
  onOpenDetails,
  onRevokeAll,
}: {
  itemName: string;
  canManage: boolean;
  onOpenAssign: () => void;
  onOpenEditGroup: () => void;
  onOpenDetails: () => void;
  onRevokeAll?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={t("attendees.items.moreAria", { name: itemName })}
            className="size-7 text-text-3 hover:text-foreground"
          />
        }
      >
        <MoreHorizontalIcon className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canManage ? (
          <>
            <DropdownMenuItem onClick={onOpenAssign}>
              <PlusIcon className="size-3.5" aria-hidden />
              {t("attendees.items.addAllocation")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onOpenEditGroup}>
              {t("attendees.items.editAllocations")}
            </DropdownMenuItem>
            {onRevokeAll ? (
              <DropdownMenuItem variant="destructive" onClick={onRevokeAll}>
                {t("attendees.items.revokeAllUnissued")}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem onClick={onOpenDetails}>
          {t("attendees.items.viewHistory")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const VariantActionsMenu = ({
  variant,
  disabled,
  onApproveVariant,
  onDeclineVariant,
  onRevokeVariant,
}: {
  variant: AssignedItemVariant;
  disabled?: boolean | undefined;
  onApproveVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onDeclineVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onRevokeVariant?: ((variant: AssignedItemVariant) => void) | undefined;
}) => {
  const t = useTranslation();
  const items: ReactNode[] = [];
  if (
    onApproveVariant &&
    eligibleCopyIdsForAction(variant.records, "approve").length > 0
  ) {
    items.push(
      <DropdownMenuItem
        key="approve"
        disabled={disabled}
        onClick={() => onApproveVariant(variant)}
      >
        {t("attendees.items.approve")}
      </DropdownMenuItem>,
    );
  }
  if (
    onDeclineVariant &&
    eligibleCopyIdsForAction(variant.records, "decline").length > 0
  ) {
    items.push(
      <DropdownMenuItem
        key="decline"
        disabled={disabled}
        onClick={() => onDeclineVariant(variant)}
      >
        {t("attendees.items.decline")}
      </DropdownMenuItem>,
    );
  }
  if (
    onRevokeVariant &&
    eligibleCopyIdsForAction(variant.records, "revoke").length > 0
  ) {
    items.push(
      <DropdownMenuItem
        key="revoke"
        disabled={disabled}
        variant="destructive"
        onClick={() => onRevokeVariant(variant)}
      >
        {t("attendees.items.revoke")}
      </DropdownMenuItem>,
    );
  }
  if (items.length === 0) return <span className="hidden sm:block" />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={t("attendees.items.moreForVariant")}
            className="size-7 text-text-3 hover:text-foreground"
          />
        }
      >
        <MoreHorizontalIcon className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{items}</DropdownMenuContent>
    </DropdownMenu>
  );
};
