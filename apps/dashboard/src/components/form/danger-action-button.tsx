import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type DangerActionButtonProps = {
  icon: LucideIcon;
  label: ReactNode;
  onClick: () => void;
  disabled?: boolean | undefined;
  describedBy?: string | undefined;
  className?: string | undefined;
};

/**
 * Small destructive action button used inside danger-zone settings panels.
 * Outline shape with destructive text and red-soft hover.
 */
export const DangerActionButton = ({
  icon: Icon,
  label,
  onClick,
  disabled,
  describedBy,
  className,
}: DangerActionButtonProps) => (
  <Button
    type="button"
    variant="outline"
    size="sm"
    disabled={disabled}
    aria-describedby={describedBy}
    className={cn(
      "h-7 shrink-0 gap-1 rounded-md border-border bg-surface px-2.5 text-xs font-medium text-destructive shadow-none hover:border-destructive/25 hover:bg-status-red-soft hover:text-destructive",
      className,
    )}
    onClick={onClick}
  >
    <Icon className="size-3.5" aria-hidden="true" />
    {label}
  </Button>
);
