import { cn } from "@runsheet/ui/lib/utils";
import { CopyIcon, XIcon } from "lucide-react";

type RowActionsProps = {
  onDuplicate?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  duplicateLabel: string;
  removeLabel: string;
  className?: string;
};

/**
 * Duplicate + Remove icon buttons used on every editable date/guestlist/item
 * row. A button is omitted when its handler is absent — e.g. the sole remaining
 * persisted date hides Remove (last-date guard).
 */
export const RowActions = ({
  onDuplicate,
  onRemove,
  duplicateLabel,
  removeLabel,
  className,
}: RowActionsProps) => (
  <div className={cn("inline-flex items-center gap-1", className)}>
    {onDuplicate ? (
      <button
        type="button"
        aria-label={duplicateLabel}
        title={duplicateLabel}
        onClick={onDuplicate}
        className="grid size-11 md:size-8 place-items-center rounded-md text-text-3 transition-colors hover:bg-hover hover:text-foreground"
      >
        <CopyIcon aria-hidden="true" className="size-4" />
      </button>
    ) : null}
    {onRemove ? (
      <button
        type="button"
        aria-label={removeLabel}
        title={removeLabel}
        onClick={onRemove}
        className="grid size-11 md:size-8 place-items-center rounded-md text-text-3 transition-colors hover:bg-status-red-soft hover:text-status-red-fg"
      >
        <XIcon aria-hidden="true" className="size-4" />
      </button>
    ) : null}
  </div>
);
