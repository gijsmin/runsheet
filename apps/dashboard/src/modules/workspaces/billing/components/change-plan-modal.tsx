import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { ChevronLeftIcon } from "lucide-react";
import { getPlanNameKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import {
  flowNoteKey,
  intervalLabel,
} from "@/modules/workspaces/billing/lib/change-plan-modal-display";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import type { ChangePlanModalProps } from "./change-plan-modal.types";
import {
  ChangePlanModalBody,
  EnterpriseContactLink,
  FlowNote,
  HeaderDescription,
} from "./change-plan-modal-content";
import { useChangePlanModalState } from "./use-change-plan-modal-state";

export const ChangePlanModal = (props: ChangePlanModalProps) => {
  const isMobile = useIsMobile();
  return isMobile ? (
    <ChangePlanSheetVariant {...props} />
  ) : (
    <ChangePlanDialogVariant {...props} />
  );
};

const ChangePlanDialogVariant = (props: ChangePlanModalProps) => {
  const t = useTranslation();
  const state = useChangePlanModalState(props);
  const { open, onOpenChange, currentPlan, targetPlan } = props;
  const config = state.targetConfig;
  const noteKey = flowNoteKey(config);
  const ctaLabel = config ? t(config.ctaKey) : "";
  const ctaDisabled = state.submitting || !config || config.path === "INVALID";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("billing.modal.changePlan.title")}</DialogTitle>
          <DialogDescription>
            <HeaderDescription
              currentPlan={currentPlan}
              currentInterval={props.currentInterval}
            />
          </DialogDescription>
        </DialogHeader>
        <ChangePlanModalBody
          plans={props.plans}
          currentPlan={currentPlan}
          targetPlan={targetPlan}
          interval={state.interval}
          setInterval={state.setInterval}
          onTargetPlanChange={props.onTargetPlanChange}
          targetConfig={config}
          showDowngradeWarning={state.showDowngradeWarning}
          downgradeViolations={state.downgradeViolations}
          downgradeOverrunFetching={state.downgradeOverrunFetching}
          errorKey={state.errorKey}
          yearlySavingsPercent={state.yearlySavingsPercent}
        />
        <FlowNote noteKey={noteKey} />
        <DialogFooter className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <EnterpriseContactLink />
          <div className="flex gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={state.submitting}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={state.submit}
              disabled={ctaDisabled}
            >
              {state.submitting ? <Spinner data-icon="inline-start" /> : null}
              {ctaLabel}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const ChangePlanSheetVariant = (props: ChangePlanModalProps) => {
  const t = useTranslation();
  const state = useChangePlanModalState(props);
  const { open, onOpenChange, currentPlan, targetPlan } = props;
  const config = state.targetConfig;
  const noteKey = flowNoteKey(config);
  const ctaLabel = config ? t(config.ctaKey) : "";
  const ctaDisabled = state.submitting || !config || config.path === "INVALID";

  const intervalLabelLower = intervalLabel(props.currentInterval, t);
  const currentPlanName = currentPlan
    ? t(getPlanNameKey(currentPlan.key as PlanKey))
    : null;
  const subtitleMobile = currentPlan
    ? intervalLabelLower
      ? t("billing.modal.changePlan.subtitleMobile", {
          plan: currentPlanName ?? "",
          interval: intervalLabelLower,
        })
      : t("billing.modal.changePlan.subtitleMobileNoInterval", {
          plan: currentPlanName ?? "",
        })
    : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="flex h-full w-full flex-col gap-0 rounded-none p-0"
      >
        <SheetHeader className="flex flex-row items-start gap-3 border-b border-border-1 p-4">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0"
            onClick={() => onOpenChange(false)}
            aria-label={t("common.cancel")}
          >
            <ChevronLeftIcon className="size-5" />
          </Button>
          <div className="flex min-w-0 flex-1 flex-col">
            <SheetTitle className="font-heading text-lg font-medium text-text-1">
              {t("billing.modal.changePlan.title")}
            </SheetTitle>
            {subtitleMobile ? (
              <p className="text-sm text-text-2">{subtitleMobile}</p>
            ) : null}
          </div>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
          <p className="text-sm text-text-2">
            {t("billing.modal.changePlan.descriptionMobile")}
          </p>
          <ChangePlanModalBody
            plans={props.plans}
            currentPlan={currentPlan}
            targetPlan={targetPlan}
            interval={state.interval}
            setInterval={state.setInterval}
            onTargetPlanChange={props.onTargetPlanChange}
            targetConfig={config}
            showDowngradeWarning={state.showDowngradeWarning}
            downgradeViolations={state.downgradeViolations}
            downgradeOverrunFetching={state.downgradeOverrunFetching}
            errorKey={state.errorKey}
            yearlySavingsPercent={state.yearlySavingsPercent}
            compact
          />
          <FlowNote noteKey={noteKey} />
        </div>
        <div className="flex w-full flex-col gap-3 border-t border-border-1 p-4">
          <div className="flex items-center justify-center">
            <EnterpriseContactLink compact />
          </div>
          <div className="flex w-full items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={() => onOpenChange(false)}
              disabled={state.submitting}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="lg"
              className="flex-1"
              onClick={state.submit}
              disabled={ctaDisabled}
            >
              {state.submitting ? <Spinner data-icon="inline-start" /> : null}
              {ctaLabel}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
