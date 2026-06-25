import { Label } from "@runsheet/ui/components/ui/label";
import { Slider } from "@runsheet/ui/components/ui/slider";

export type StepSliderFieldProps = {
  /** Field label shown on the left (e.g. "Corners"). */
  label: string;
  /** Ordered semantic step labels, one per slider stop. */
  steps: readonly string[];
  /** Current step index into `steps`. */
  index: number;
  onIndexChange: (index: number) => void;
  disabled?: boolean;
  /** Accessible name for the slider; falls back to `label`. */
  ariaLabel?: string;
};

/**
 * A stepped slider rendered as a labelled row: the field label on the left, the
 * selected step's semantic label on the right (never a raw value), and a discrete
 * Base UI slider below. Keyboard-accessible; the thumb announces the semantic step
 * to screen readers. Used for the template "Corners" and "Padding" controls.
 */
export const StepSliderField = ({
  label,
  steps,
  index,
  onIndexChange,
  disabled,
  ariaLabel,
}: StepSliderFieldProps) => {
  const current = steps.at(index) ?? "";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-text-2 text-xs">{label}</Label>
        <span className="text-text-3 text-xs">{current}</span>
      </div>
      <Slider
        aria-label={ariaLabel ?? label}
        value={index}
        min={0}
        max={steps.length - 1}
        step={1}
        disabled={disabled}
        onValueChange={(value) =>
          onIndexChange(typeof value === "number" ? value : (value[0] ?? 0))
        }
        getAriaValueText={(value) => steps.at(value) ?? ""}
      />
    </div>
  );
};
