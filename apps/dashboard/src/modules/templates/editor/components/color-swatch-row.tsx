import { ColorSpectrum } from "@runsheet/ui/components/forms/color-spectrum";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { isLightColor } from "@runsheet/ui/lib/color";
import { cn } from "@runsheet/ui/lib/utils";
import { motion } from "@runsheet/ui/motion/react";
import { CheckIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

export type ColorSwatchRowProps = {
  label: string;
  value: string;
  /** Curated preset swatches for this field; should include the default value. */
  palette: readonly string[];
  disabled?: boolean;
  onChange: (hex: string) => void;
};

/**
 * One colour field as a full-width divided swatch strip: a label + the hex value,
 * then equal-width preset swatches (active one ringed) plus a "+" custom swatch
 * that opens a draggable spectrum picker for arbitrary colours / hex entry.
 */
export const ColorSwatchRow = ({
  label,
  value,
  palette,
  disabled,
  onChange,
}: ColorSwatchRowProps) => {
  const [open, setOpen] = useState(false);
  const current = value.toLowerCase();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-text-2 text-xs">{label}</Label>
        <span className="font-mono text-text-3 text-xxs uppercase">
          {value}
        </span>
      </div>
      <div className="flex items-stretch gap-1.5">
        {palette.map((color) => {
          const selected = color.toLowerCase() === current;
          return (
            <button
              key={color}
              type="button"
              aria-label={color}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onChange(color)}
              className={cn(
                "grid h-8 flex-1 place-items-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                selected
                  ? "border-foreground ring-2 ring-foreground/20"
                  : "border-border-2 hover:border-border-3",
              )}
              style={{ backgroundColor: color }}
            >
              {selected ? (
                <motion.span
                  className="inline-flex"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22 }}
                >
                  <CheckIcon
                    className="size-3.5"
                    strokeWidth={3}
                    style={{
                      color: isLightColor(color) ? "#1F2933" : "#FFFFFF",
                    }}
                    aria-hidden="true"
                  />
                </motion.span>
              ) : null}
            </button>
          );
        })}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <button
                type="button"
                aria-label={`${label} — custom`}
                disabled={disabled}
                className={cn(
                  "grid h-8 flex-1 place-items-center rounded-md text-white ring-1 ring-black/10 transition-opacity",
                  disabled
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer hover:opacity-90",
                )}
                style={{
                  background:
                    "conic-gradient(from 180deg, #ef4444, #f59e0b, #22c55e, #3b82f6, #a855f7, #ef4444)",
                }}
              >
                <PlusIcon className="size-4 drop-shadow" aria-hidden="true" />
              </button>
            }
          />
          <PopoverContent align="end" className="w-auto p-2">
            <ColorSpectrum
              value={value}
              onChange={onChange}
              ariaLabel={label}
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
};
