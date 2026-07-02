import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import { useCancelWorkspaceSubscription } from "@/modules/workspaces/billing/api/use-cancel-workspace-subscription";
import { useChangeWorkspaceSubscriptionPlan } from "@/modules/workspaces/billing/api/use-change-workspace-subscription-plan";
import { usePlanDowngradeOverrun } from "@/modules/workspaces/billing/api/use-plan-downgrade-overrun";
import { useStartWorkspaceCheckout } from "@/modules/workspaces/billing/api/use-start-workspace-checkout";
import { mapBillingErrorCode } from "@/modules/workspaces/billing/lib/billing-error-map";
import { calculateSavingsPercentage } from "@/modules/workspaces/billing/lib/calculate-savings-percentage";
import {
  type ChangePlanModalTarget,
  resolveChangePlanModalTarget,
} from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import type { PlanKey } from "@/modules/workspaces/billing/lib/plan-key";
import { navigateToCheckout } from "@/modules/workspaces/billing/lib/safe-external-navigate";
import type {
  BillingInterval,
  ChangePlanModalProps,
} from "./change-plan-modal.types";

export const useChangePlanModalState = ({
  open,
  workspaceId,
  currentPlan,
  targetPlan,
  currentInterval,
  initialInterval,
  onSuccess,
  onOpenChange,
}: ChangePlanModalProps) => {
  const t = useTranslation();
  const defaultInterval = currentInterval ?? initialInterval ?? "YEARLY";
  const [interval, setInterval] = useState<BillingInterval>(defaultInterval);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);

  const startCheckout = useStartWorkspaceCheckout(workspaceId);
  const changePlan = useChangeWorkspaceSubscriptionPlan(workspaceId);
  const cancel = useCancelWorkspaceSubscription(workspaceId);

  useEffect(() => {
    if (!open) return;
    setInterval(defaultInterval);
    setErrorKey(null);
  }, [defaultInterval, open]);

  useEffect(() => {
    setErrorKey(null);
  }, [targetPlan?.key]);

  const targetConfig = useMemo<ChangePlanModalTarget | null>(() => {
    if (!currentPlan || !targetPlan) return null;
    return resolveChangePlanModalTarget({
      current: currentPlan.key as PlanKey,
      target: targetPlan.key as PlanKey,
    });
  }, [currentPlan, targetPlan]);

  const downgradeTargetPlanKey =
    targetConfig?.showDowngradeWarning === true && targetPlan
      ? (targetPlan.key as PlanKey)
      : null;
  const downgradeOverrun = usePlanDowngradeOverrun(
    workspaceId,
    downgradeTargetPlanKey,
    { paused: !open },
  );
  const downgradeViolations = downgradeOverrun.overrun?.violations ?? [];

  const yearlySavingsPercent = useMemo(() => {
    if (
      !targetPlan ||
      targetPlan.key === "FREE" ||
      targetPlan.key === "ENTERPRISE"
    )
      return 0;
    return calculateSavingsPercentage(
      targetPlan.monthlyPriceCents,
      targetPlan.yearlyMonthlyPriceCents,
    );
  }, [targetPlan]);

  const showDowngradeWarning =
    targetConfig?.showDowngradeWarning === true &&
    (downgradeOverrun.fetching || downgradeViolations.length > 0);

  const submitting =
    startCheckout.fetching || changePlan.fetching || cancel.fetching;

  const submit = async () => {
    if (!targetConfig || !targetPlan) return;
    setErrorKey(null);
    try {
      switch (targetConfig.mutation) {
        case "startCheckout": {
          const payload = await startCheckout.mutate({
            planKey: targetPlan.key,
            interval,
          });
          const url = payload?.checkoutUrl;
          if (!url) {
            setErrorKey("billing.errors.BILLING_STRIPE_CHECKOUT_FAILED");
            return;
          }
          const result = navigateToCheckout(url);
          if (!result.ok) {
            setErrorKey("billing.errors.BILLING_STRIPE_CHECKOUT_FAILED");
          }
          return;
        }
        case "changePlan": {
          await changePlan.mutate({ planKey: targetPlan.key, interval });
          toast.success(t("billing.toast.planChanged"));
          onSuccess();
          onOpenChange(false);
          return;
        }
        case "cancel": {
          await cancel.mutate();
          toast.success(t("billing.toast.cancelScheduled"));
          onSuccess();
          onOpenChange(false);
          return;
        }
        default:
          return;
      }
    } catch (error) {
      const appError = coerceAppError(error);
      setErrorKey(mapBillingErrorCode(appError?.code));
    }
  };

  return {
    interval,
    setInterval,
    targetConfig,
    showDowngradeWarning,
    downgradeViolations,
    downgradeOverrunFetching: downgradeOverrun.fetching,
    submitting,
    submit,
    errorKey,
    yearlySavingsPercent,
  };
};
