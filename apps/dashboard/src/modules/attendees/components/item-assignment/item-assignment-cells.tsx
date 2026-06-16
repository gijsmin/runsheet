import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import type { CellAllocationStatus } from "@/modules/attendees/lib/item-assignment/item-assignment-table";

/** Parse a raw input value into a non-negative integer (empty/invalid → 0). */
export const parseQuantity = (raw: string): number => {
  const digits = raw.replace(/\D/g, "");
  return digits === "" ? 0 : Number.parseInt(digits, 10);
};

/**
 * The create-attendee quantity cell: a bare numeric input (the shared table shell
 * owns the surrounding `<TableCell>`, divider and unavailable-dash). Renders the
 * staged value; medium/foreground when > 0, muted at 0.
 */
export const QuantityInputCell = ({
  value,
  itemName,
  columnLabel,
  disabled,
  onChange,
}: {
  value: number;
  itemName: string;
  columnLabel: string;
  disabled: boolean;
  onChange: (quantity: number) => void;
}) => {
  const t = useTranslation();
  return (
    <Input
      size="sm"
      inputMode="numeric"
      value={String(value)}
      disabled={disabled}
      aria-label={t("attendees.create.quantityCellLabel", {
        item: itemName,
        column: columnLabel,
      })}
      onChange={(event) => onChange(parseQuantity(event.target.value))}
      onFocus={(event) => event.currentTarget.select()}
      className={cn(
        "mx-auto w-14 px-1 text-center tabular-nums shadow-none",
        value > 0 ? "font-medium text-foreground" : "text-text-4",
      )}
    />
  );
};

/** Resolved status words for a cell's screen-reader label + dot tooltip. */
export type AllocationStatusLabels = {
  pending: string;
  approved: string;
  mixed: string;
};

/**
 * Subtle, calm status adornment for a detail cell. Approved/empty stay quiet (no
 * dot); only attention-worthy states are flagged — a solid yellow dot for
 * all-pending, and a green dot ringed yellow for a mixed cell (so it never
 * pretends to be one status). Decorative; the status word rides on the input's
 * aria-label so it is not color-only.
 */
const StatusDot = ({
  status,
  labels,
}: {
  status: CellAllocationStatus;
  labels: AllocationStatusLabels;
}) => {
  if (status === "all-pending") {
    return (
      <span
        title={labels.pending}
        aria-hidden="true"
        className="absolute -top-1 -right-1 size-2 rounded-full bg-status-yellow"
      />
    );
  }
  if (status === "mixed") {
    return (
      <span
        title={labels.mixed}
        aria-hidden="true"
        className="absolute -top-1 -right-1 size-2 rounded-full border border-status-yellow bg-status-green"
      />
    );
  }
  return null;
};

const statusWord = (
  status: CellAllocationStatus,
  labels: AllocationStatusLabels,
): string | null => {
  if (status === "all-pending") return labels.pending;
  if (status === "all-approved") return labels.approved;
  if (status === "mixed") return labels.mixed;
  return null;
};

/**
 * Detail Items-tab cell: the quantity input (the shell owns the `<TableCell>` and
 * unavailable-dash) plus a subtle live-status dot. A dirty (staged) cell gets a
 * brand-outlined input; the dot reflects the live baseline status, not the staged
 * value (status only changes after save + refetch).
 */
export const AllocationCell = ({
  value,
  status,
  dirty,
  disabled,
  itemName,
  columnLabel,
  statusLabels,
  onChange,
}: {
  value: number;
  status: CellAllocationStatus;
  dirty: boolean;
  disabled: boolean;
  itemName: string;
  columnLabel: string;
  statusLabels: AllocationStatusLabels;
  onChange: (quantity: number) => void;
}) => {
  const t = useTranslation();
  const base = t("attendees.create.quantityCellLabel", {
    item: itemName,
    column: columnLabel,
  });
  const word = value > 0 ? statusWord(status, statusLabels) : null;
  return (
    <div className="relative mx-auto w-14">
      <Input
        size="sm"
        inputMode="numeric"
        value={String(value)}
        disabled={disabled}
        aria-label={word ? `${base}, ${word}` : base}
        onChange={(event) => onChange(parseQuantity(event.target.value))}
        onFocus={(event) => event.currentTarget.select()}
        className={cn(
          "w-14 px-1 text-center tabular-nums shadow-none",
          value > 0 ? "font-medium text-foreground" : "text-text-4",
          dirty && "border-brand/70",
        )}
      />
      <StatusDot status={status} labels={statusLabels} />
    </div>
  );
};
