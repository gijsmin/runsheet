import { DropdownMenuTrigger } from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import { MoreHorizontalIcon } from "lucide-react";
import type { MouseEventHandler } from "react";

type OverflowMenuTriggerProps = {
  ariaLabel: string;
  componentName?: string | undefined;
  className?: string | undefined;
  iconClassName?: string | undefined;
  onClick?: MouseEventHandler<HTMLButtonElement> | undefined;
};

export const OverflowMenuTrigger = ({
  ariaLabel,
  componentName,
  className,
  iconClassName = "size-3.5",
  onClick,
}: OverflowMenuTriggerProps) => (
  <DropdownMenuTrigger
    render={
      <button
        type="button"
        data-component={componentName}
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded text-text-3 hover:bg-muted hover:text-foreground",
          className,
        )}
        aria-label={ariaLabel}
        onClick={onClick}
      />
    }
  >
    <MoreHorizontalIcon className={iconClassName} aria-hidden="true" />
  </DropdownMenuTrigger>
);
