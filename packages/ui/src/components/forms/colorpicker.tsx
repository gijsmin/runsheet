"use client";

import { CheckIcon } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

export const DEFAULT_COLOR_PICKER_PALETTE = [
  "#7C5CE0",
  "#0EA5E9",
  "#22C55E",
  "#F97316",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#64748B",
] as const;

type ColorPickerProps = {
  value: string;
  onValueChange: (color: string) => void;
  colors?: readonly string[];
  disabled?: boolean;
  ariaLabel: string;
  align?: React.ComponentProps<typeof PopoverContent>["align"];
  triggerSize?: "sm" | "default";
  id?: string;
  className?: string;
};

/** Popover-based color swatch picker: small swatch trigger, grid of choices in popover. */
export const ColorPicker = ({
  value,
  onValueChange,
  colors = DEFAULT_COLOR_PICKER_PALETTE,
  disabled,
  ariaLabel,
  align = "start",
  triggerSize = "default",
  id,
  className,
}: ColorPickerProps) => {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            aria-label={ariaLabel}
            disabled={disabled}
            variant="outline"
            className={cn(
              "rounded-md border-border-2 p-0 hover:border-border-3",
              triggerSize === "sm" ? "size-4" : "size-7",
              className,
            )}
            style={{ backgroundColor: value }}
          />
        }
      />
      <PopoverContent align={align} className="w-auto p-2">
        <div
          className="grid grid-cols-4 gap-1.5"
          role="listbox"
          aria-label={ariaLabel}
        >
          {colors.map((color) => {
            const selected = color === value;
            return (
              <button
                key={color}
                type="button"
                role="option"
                aria-selected={selected}
                aria-label={color}
                onClick={() => {
                  onValueChange(color);
                  setOpen(false);
                }}
                className={cn(
                  "grid size-7 place-items-center rounded-md border transition-transform hover:scale-105",
                  selected
                    ? "border-foreground ring-2 ring-foreground/20"
                    : "border-border",
                )}
                style={{ backgroundColor: color }}
              >
                {selected ? (
                  <CheckIcon aria-hidden="true" className="size-3 text-white" />
                ) : null}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
};
