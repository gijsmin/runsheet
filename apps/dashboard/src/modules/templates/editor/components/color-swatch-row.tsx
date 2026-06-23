import { Label } from "@runsheet/ui/components/ui/label";
import { cn } from "@runsheet/ui/lib/utils";
import { motion } from "@runsheet/ui/motion/react";
import { CheckIcon, PlusIcon } from "lucide-react";

export type ColorSwatchRowProps = {
  label: string;
  value: string;
  /** Curated preset swatches for this field; should include the default value. */
  palette: readonly string[];
  disabled?: boolean;
  onChange: (hex: string) => void;
};

/** Perceived luminance test, to pick a contrasting checkmark on the swatch. */
const isLightColor = (hex: string): boolean => {
  const value = hex.replace("#", "");
  if (value.length < 6) return true;
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
};

/**
 * One color field as an inline swatch strip (matches the template-styles design):
 * a label + the hex value, then a row of preset swatches with the active one
 * ringed, plus a native color input as the "custom" affordance.
 */
export const ColorSwatchRow = ({
  label,
  value,
  palette,
  disabled,
  onChange,
}: ColorSwatchRowProps) => {
  const current = value.toLowerCase();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-text-2 text-xs">{label}</Label>
        <span className="font-mono text-text-3 text-xxs uppercase">
          {value}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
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
                "grid size-5 place-items-center rounded-md border transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50",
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
                    className="size-3"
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
        <label
          className={cn(
            "relative grid size-5 place-items-center rounded-md text-white shadow-sm ring-1 ring-black/10 transition-transform",
            disabled
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:scale-110",
          )}
          style={{
            background:
              "conic-gradient(from 180deg, #ef4444, #f59e0b, #22c55e, #3b82f6, #a855f7, #ef4444)",
          }}
        >
          <PlusIcon className="size-3 drop-shadow" aria-hidden="true" />
          <input
            type="color"
            value={value}
            disabled={disabled}
            aria-label={`${label} — custom`}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
        </label>
      </div>
    </div>
  );
};
