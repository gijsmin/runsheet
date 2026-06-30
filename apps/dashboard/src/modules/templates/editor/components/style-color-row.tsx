import { ColorSpectrum } from "@runsheet/ui/components/forms/color-spectrum";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { isLightColor } from "@runsheet/ui/lib/color";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

export type StyleColorRowProps = {
  label: string;
  value: string;
  /** Curated preset swatches for this field; should include the default value. */
  palette: readonly string[];
  disabled?: boolean;
  onChange: (hex: string) => void;
};

/**
 * One template-style colour token as a compact row: a swatch button on the left
 * (opens a popover with curated presets + a draggable spectrum / hex picker),
 * the field label, and the current hex value on the right. Matches the v2
 * Template-styles panel colour rows.
 */
export const StyleColorRow = ({
  label,
  value,
  palette,
  disabled,
  onChange,
}: StyleColorRowProps) => {
  const [open, setOpen] = useState(false);
  const current = value.toLowerCase();
  return (
    <div className="flex items-center gap-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label={label}
              disabled={disabled}
              className={cn(
                "size-6 shrink-0 rounded-md border border-border-2 ring-1 ring-black/5 ring-inset transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                disabled ? "" : "cursor-pointer hover:border-border-3",
              )}
              style={{ backgroundColor: value }}
            />
          }
        />
        <PopoverContent
          align="start"
          aria-label={label}
          className="w-auto space-y-2 p-2"
        >
          <div className="grid grid-cols-8 gap-1">
            {palette.map((color) => {
              const selected = color.toLowerCase() === current;
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={color}
                  aria-pressed={selected}
                  onClick={() => onChange(color)}
                  className={cn(
                    "grid size-6 place-items-center rounded-md border transition-colors",
                    selected
                      ? "border-foreground ring-2 ring-foreground/20"
                      : "border-border-2 hover:border-border-3",
                  )}
                  style={{ backgroundColor: color }}
                >
                  {selected ? (
                    <CheckIcon
                      className="size-3.5"
                      strokeWidth={3}
                      style={{
                        color: isLightColor(color) ? "#1F2933" : "#FFFFFF",
                      }}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          <ColorSpectrum value={value} onChange={onChange} ariaLabel={label} />
        </PopoverContent>
      </Popover>
      <Label className="flex-1 text-text-2 text-xs">{label}</Label>
      <span className="font-mono text-text-3 text-xxs uppercase">{value}</span>
    </div>
  );
};
