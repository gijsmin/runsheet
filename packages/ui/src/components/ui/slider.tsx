import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import { cn } from "../../lib/utils";

/**
 * Single-thumb slider built on Base UI's Slider. Composed API: pass
 * `value`/`min`/`max`/`step`/`onValueChange`. For a *stepped* control set an
 * integer `step` and supply `getAriaValueText` so screen readers announce a
 * semantic label (e.g. "Rounded") instead of the raw number. Visuals come from
 * v2.5/shadcn tokens, so it works in both light and dark themes. Keyboard
 * support (arrows / Home / End / Page Up·Down) is built in.
 */
function Slider({
  className,
  getAriaValueText,
  "aria-label": ariaLabel,
  ...props
}: SliderPrimitive.Root.Props & {
  /** Maps the current numeric value to the text screen readers announce. */
  getAriaValueText?: (value: number) => string;
}) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn("relative w-full touch-none select-none", className)}
      {...props}
    >
      <SliderPrimitive.Control
        data-slot="slider-control"
        className="flex w-full items-center py-1.5 data-disabled:cursor-not-allowed data-disabled:opacity-50"
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative h-1.5 w-full grow rounded-full bg-input"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-indicator"
            className="h-full rounded-full bg-primary"
          />
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            getAriaLabel={ariaLabel ? () => ariaLabel : undefined}
            getAriaValueText={
              getAriaValueText
                ? (_formatted, value) => getAriaValueText(value)
                : undefined
            }
            className="size-4 rounded-full border border-primary bg-background shadow-xs outline-none transition-[box-shadow] focus-visible:ring-3 focus-visible:ring-ring/50 data-dragging:ring-3 data-dragging:ring-ring/50"
          />
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };
