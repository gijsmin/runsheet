import type { TranslationKey } from "@runsheet/i18n";
import type { PlanKey } from "@/modules/workspaces/billing/lib/plan-key";

/**
 * Resolves the change-plan modal's configuration for a given (current,
 * target) plan pair: which mutation runs, which CTA / header label to render,
 * whether the interval toggle is shown, and whether the over-limit downgrade
 * warning is displayed.
 *
 * Pure function — the component owns mutation execution and the live interval
 * toggle state.
 */

export type { PlanKey };

type ChangePlanPath =
  | "FREE_TO_PRO"
  | "FREE_TO_SCALE"
  | "PRO_TO_SCALE"
  | "SCALE_TO_PRO"
  | "PAID_TO_FREE"
  | "INVALID";

type ChangePlanMutation = "startCheckout" | "changePlan" | "cancel";

type ChangePlanDirection = "upgrade" | "downgrade" | "invalid";

export type ChangePlanModalTarget = {
  path: ChangePlanPath;
  mutation: ChangePlanMutation | null;
  direction: ChangePlanDirection;
  ctaKey: TranslationKey;
  headerKey: TranslationKey;
  showIntervalToggle: boolean;
  showDowngradeWarning: boolean;
};

type Input = { current: PlanKey; target: PlanKey };

const upgradeHeader: TranslationKey = "billing.modal.title.upgrade";
const downgradeHeader: TranslationKey = "billing.modal.title.downgrade";

export const resolveChangePlanModalTarget = ({
  current,
  target,
}: Input): ChangePlanModalTarget => {
  // Enterprise is contact-only. It is not a selectable change-plan target,
  // so any (current, ENTERPRISE) pair resolves to INVALID. The modal exposes
  // the Enterprise contact affordance via a separate footer link.
  if (target === "ENTERPRISE") {
    return {
      path: "INVALID",
      mutation: null,
      direction: "invalid",
      ctaKey: "billing.actions.contactUs",
      headerKey: upgradeHeader,
      showIntervalToggle: false,
      showDowngradeWarning: false,
    };
  }

  if (current === target) {
    return {
      path: "INVALID",
      mutation: null,
      direction: "invalid",
      ctaKey: "billing.actions.contactUs",
      headerKey: upgradeHeader,
      showIntervalToggle: false,
      showDowngradeWarning: false,
    };
  }

  if (current === "FREE" && target === "PRO") {
    return {
      path: "FREE_TO_PRO",
      mutation: "startCheckout",
      direction: "upgrade",
      ctaKey: "billing.actions.continueToCheckout",
      headerKey: upgradeHeader,
      showIntervalToggle: true,
      showDowngradeWarning: false,
    };
  }

  if (current === "FREE" && target === "SCALE") {
    return {
      path: "FREE_TO_SCALE",
      mutation: "startCheckout",
      direction: "upgrade",
      ctaKey: "billing.actions.continueToCheckout",
      headerKey: upgradeHeader,
      showIntervalToggle: true,
      showDowngradeWarning: false,
    };
  }

  if (current === "PRO" && target === "SCALE") {
    return {
      path: "PRO_TO_SCALE",
      mutation: "changePlan",
      direction: "upgrade",
      ctaKey: "billing.actions.confirmUpgrade",
      headerKey: upgradeHeader,
      showIntervalToggle: true,
      showDowngradeWarning: false,
    };
  }

  if (current === "SCALE" && target === "PRO") {
    return {
      path: "SCALE_TO_PRO",
      mutation: "changePlan",
      direction: "downgrade",
      ctaKey: "billing.actions.confirmDowngrade",
      headerKey: downgradeHeader,
      showIntervalToggle: true,
      showDowngradeWarning: true,
    };
  }

  if ((current === "PRO" || current === "SCALE") && target === "FREE") {
    return {
      path: "PAID_TO_FREE",
      mutation: "cancel",
      direction: "downgrade",
      ctaKey: "billing.actions.scheduleDowngrade",
      headerKey: downgradeHeader,
      showIntervalToggle: false,
      showDowngradeWarning: true,
    };
  }

  // Should not reach here for valid plan combinations; treated as INVALID so
  // the modal stays inert rather than calling a wrong mutation.
  return {
    path: "INVALID",
    mutation: null,
    direction: "invalid",
    ctaKey: "billing.actions.contactUs",
    headerKey: upgradeHeader,
    showIntervalToggle: false,
    showDowngradeWarning: false,
  };
};
