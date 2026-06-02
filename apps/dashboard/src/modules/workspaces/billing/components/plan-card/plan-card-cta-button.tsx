import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import type { PlanCardCtaState } from "@/modules/workspaces/billing/lib/plan-card-cta-state";
import type { PlanCardViewModel } from "@/modules/workspaces/billing/lib/plan-card-view-model";

export const PlanCardCtaButton = ({
  cta,
  viewModel,
  onClick,
}: {
  cta: PlanCardCtaState;
  viewModel: PlanCardViewModel;
  onClick: () => void;
}) => (
  <Button
    type="button"
    variant={cta.kind === "currentPlan" || cta.disabled ? "outline" : "default"}
    size="sm"
    className={cn(
      "w-full",
      (cta.kind === "currentPlan" || cta.disabled) &&
        "bg-surface-3 text-text-3 disabled:opacity-100",
      viewModel.isSubtleMobileCta &&
        "bg-transparent text-text-1 shadow-none hover:bg-muted md:bg-primary md:text-primary-foreground md:hover:bg-primary-hover",
    )}
    onClick={onClick}
    disabled={cta.disabled}
    aria-describedby={
      cta.disabled && cta.disabledReasonKey
        ? "plan-card-readonly-helper"
        : undefined
    }
  >
    {viewModel.ctaLabel}
  </Button>
);
