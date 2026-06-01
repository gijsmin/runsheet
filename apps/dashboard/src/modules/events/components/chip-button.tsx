import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon } from "lucide-react";
import * as React from "react";

type ChipButtonProps = React.ComponentPropsWithoutRef<"button"> & {
  variant?: "default" | "ghost";
  icon?: React.ReactNode;
};

/** Quick-add chip button used in create-event trays (v13 design §schedule-tray). */
export const ChipButton = React.forwardRef<HTMLButtonElement, ChipButtonProps>(
  (
    {
      children,
      className,
      type = "button",
      variant = "default",
      icon,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex h-6 items-center gap-2 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors",
        variant === "default"
          ? "border border-border-2 bg-surface text-text-2 hover:bg-hover hover:text-foreground hover:border-border-3"
          : "border border-transparent bg-transparent text-text-3 hover:bg-hover hover:text-foreground",
        className,
      )}
      {...props}
    >
      {icon ?? <PlusIcon aria-hidden="true" className="size-3 text-text-3" />}
      {children}
    </button>
  ),
);
ChipButton.displayName = "ChipButton";
