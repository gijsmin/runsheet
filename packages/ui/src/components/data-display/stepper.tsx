import { CheckIcon } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/utils";

export type StepperStepState = "complete" | "current" | "upcoming";

export interface StepperStep {
  /** Stable key for the step. */
  id: string;
  /** Primary step label. */
  label: React.ReactNode;
  /** Optional supporting copy shown under the label. */
  description?: React.ReactNode | undefined;
}

interface StepperProps
  extends Omit<React.ComponentPropsWithoutRef<"ol">, "children"> {
  /** Ordered steps to render. */
  steps: StepperStep[];
  /** Zero-based index of the active step; earlier steps render as complete. */
  current: number;
  orientation?: "horizontal" | "vertical" | undefined;
}

const stepStateFor = (index: number, current: number): StepperStepState =>
  index < current ? "complete" : index === current ? "current" : "upcoming";

/**
 * Multi-step progress indicator for wizards and checkout-style flows
 * (order portal, template-editor setup). Presentational and copy-as-prop —
 * step state is derived purely from `current`. v2.5 brand tokens; no shadows.
 */
const StepCircle = ({
  state,
  index,
}: {
  state: StepperStepState;
  index: number;
}) => (
  <span
    className={cn(
      "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums transition-colors",
      state === "complete" &&
        "border-primary bg-primary text-primary-foreground",
      state === "current" && "border-primary bg-accent text-primary",
      state === "upcoming" &&
        "border-border bg-background text-muted-foreground",
    )}
    aria-hidden="true"
  >
    {state === "complete" ? <CheckIcon className="size-3.5" /> : index + 1}
  </span>
);

export const Stepper = React.forwardRef<HTMLOListElement, StepperProps>(
  (
    { steps, current, orientation = "horizontal", className, ...props },
    ref,
  ) => {
    const isVertical = orientation === "vertical";
    return (
      <ol
        ref={ref}
        className={cn(
          isVertical ? "flex flex-col" : "flex items-center",
          className,
        )}
        {...props}
      >
        {steps.map((step, index) => {
          const state = stepStateFor(index, current);
          const isLast = index === steps.length - 1;
          const labelClass = cn(
            "text-sm leading-snug",
            state === "upcoming"
              ? "text-muted-foreground"
              : "font-medium text-foreground",
          );

          if (isVertical) {
            return (
              <li
                key={step.id}
                className="flex gap-3"
                aria-current={state === "current" ? "step" : undefined}
              >
                <div className="flex flex-col items-center">
                  <StepCircle state={state} index={index} />
                  {isLast ? null : (
                    <span
                      className={cn(
                        "my-1 min-h-5 w-px flex-1",
                        index < current ? "bg-primary" : "bg-border",
                      )}
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="flex flex-col pb-6 last:pb-0">
                  <span className={labelClass}>{step.label}</span>
                  {step.description ? (
                    <span className="mt-0.5 text-xs text-muted-foreground">
                      {step.description}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          }

          return (
            <React.Fragment key={step.id}>
              <li
                className="flex items-center gap-2.5"
                aria-current={state === "current" ? "step" : undefined}
              >
                <StepCircle state={state} index={index} />
                <div className="flex flex-col">
                  <span className={labelClass}>{step.label}</span>
                  {step.description ? (
                    <span className="mt-0.5 text-xs text-muted-foreground">
                      {step.description}
                    </span>
                  ) : null}
                </div>
              </li>
              {isLast ? null : (
                <span
                  className={cn(
                    "mx-3 h-px min-w-6 flex-1",
                    index < current ? "bg-primary" : "bg-border",
                  )}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    );
  },
);
Stepper.displayName = "Stepper";
