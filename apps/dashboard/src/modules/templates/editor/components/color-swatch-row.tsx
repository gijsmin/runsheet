import { Label } from "@runsheet/ui/components/ui/label";
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon } from "lucide-react";

export type ColorSwatchRowProps = {
  label: string;
  value: string;
  /** Curated preset swatches for this field; should include the default value. */
  palette: readonly string[];
  disabled?: boolean;
  onChange: (hex: string) => void;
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
                "size-5 rounded-md border transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50",
                selected
                  ? "border-foreground ring-2 ring-foreground/20"
                  : "border-border-2 hover:border-border-3",
              )}
              style={{ backgroundColor: color }}
            />
          );
        })}
        <label
          className={cn(
            "relative grid size-5 place-items-center rounded-md border border-border-2 border-dashed bg-surface text-text-3",
            disabled
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:border-border-3 hover:text-text-2",
          )}
        >
          <PlusIcon className="size-3" aria-hidden="true" />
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
