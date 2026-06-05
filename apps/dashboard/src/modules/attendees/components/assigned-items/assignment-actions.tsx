import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { Trash2Icon } from "lucide-react";
import type { ReactNode } from "react";

type ActionSpec = {
  label: string;
  onClick: () => void;
  disabled?: boolean | undefined;
};

/**
 * Shared footer action cluster for the assignment composer (Cancel · Assign ·
 * Assign & approve) and the inline editor (Remove · Cancel · Save · Save &
 * approve). The optional destructive action sits on the left; cancel, optional
 * secondary, and primary sit on the right. `busy` disables every button. Labels
 * are resolved by the caller — use {@link assignmentCountLabel} for the
 * zero-state-safe assign/approve counts so we never render "Assign 0 items".
 */
export const AssignmentActions = ({
  className,
  busy = false,
  destructive,
  cancel,
  secondary,
  secondaryIcon,
  primary,
}: {
  /** Container styling (the composer adds a top border; the inline editor a margin). */
  className?: string | undefined;
  busy?: boolean | undefined;
  destructive?: ActionSpec | undefined;
  cancel: Pick<ActionSpec, "label" | "onClick">;
  secondary?: ActionSpec | undefined;
  secondaryIcon?: ReactNode | undefined;
  primary: ActionSpec;
}) => (
  <div className={cn("flex items-center gap-2", className)}>
    {destructive ? (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={busy || destructive.disabled}
        onClick={destructive.onClick}
        className="shrink-0 text-status-red-fg hover:bg-status-red-soft hover:text-status-red-fg"
      >
        <Trash2Icon data-icon="inline-start" aria-hidden />
        {destructive.label}
      </Button>
    ) : null}
    <span className="flex-1" />
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={busy}
      onClick={cancel.onClick}
    >
      {cancel.label}
    </Button>
    {secondary ? (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={busy || secondary.disabled}
        onClick={secondary.onClick}
      >
        {secondaryIcon}
        {secondary.label}
      </Button>
    ) : null}
    <Button
      type="button"
      size="sm"
      disabled={busy || primary.disabled}
      onClick={primary.onClick}
    >
      {primary.label}
    </Button>
  </div>
);

/** Zero-state-safe label: the count form when `count > 0`, else the plain label. */
export const assignmentCountLabel = (
  count: number,
  withCount: string,
  plain: string,
): string => (count > 0 ? withCount : plain);
