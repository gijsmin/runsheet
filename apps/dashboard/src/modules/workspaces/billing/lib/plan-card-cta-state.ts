import type { TranslationKey } from "@runsheet/i18n";
import { canChangePlan } from "@/lib/permissions";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";

/**
 * Decides what each plan card on the Plans & Pricing page renders for the
 * workspace's current plan. Pure function — components compose the actual
 * label from `ctaLabelKey` and dispatch the change-plan modal with
 * `targetPlan`.
 */

type PlanCardCtaKind =
  | "currentPlan"
  | "upgradePaid" // Free → Pro/Scale (startCheckout) AND Pro → Scale (changePlan)
  | "downgradePaid" // Scale → Pro
  | "scheduleDowngrade" // Pro/Scale → Free
  | "contact"; // Enterprise contact CTA; never opens the change-plan modal

export type PlanCardCtaState = {
  kind: PlanCardCtaKind;
  /** Plan to open the change-plan modal with; null for currentPlan. */
  targetPlan: PlanKey | null;
  /** Whether to render the "Current plan" badge on the card. */
  showCurrentPlanBadge: boolean;
  disabled: boolean;
  /** i18n key for the CTA label; null when no CTA is rendered. */
  ctaLabelKey: TranslationKey | null;
  /** When disabled due to missing permission, the helper text key. */
  disabledReasonKey?: TranslationKey;
};

type Input = {
  card: PlanKey;
  current: PlanKey;
  permissions: readonly string[];
};

const READONLY_REASON = "billing.readonly.helper";

const resolveKind = (
  card: PlanKey,
  current: PlanKey,
): Omit<PlanCardCtaState, "disabled" | "disabledReasonKey"> => {
  if (card === current) {
    return {
      kind: "currentPlan",
      targetPlan: null,
      showCurrentPlanBadge: card !== "ENTERPRISE" || current === "ENTERPRISE",
      ctaLabelKey: null,
    };
  }

  if (card === "ENTERPRISE") {
    return {
      kind: "contact",
      targetPlan: null,
      showCurrentPlanBadge: false,
      ctaLabelKey: "billing.actions.contactUs",
    };
  }

  if (current === "ENTERPRISE") {
    // Enterprise → any other plan is sales-led in MVP; the cards stay inert.
    return {
      kind: "currentPlan",
      targetPlan: null,
      showCurrentPlanBadge: false,
      ctaLabelKey: null,
    };
  }

  if (card === "FREE") {
    // Paid → Free; the modal renders cancelWorkspaceSubscription.
    return {
      kind: "scheduleDowngrade",
      targetPlan: "FREE",
      showCurrentPlanBadge: false,
      ctaLabelKey: "billing.actions.scheduleDowngrade",
    };
  }

  if (card === "PRO") {
    if (current === "FREE") {
      return {
        kind: "upgradePaid",
        targetPlan: "PRO",
        showCurrentPlanBadge: false,
        ctaLabelKey: "billing.actions.upgradeToPro",
      };
    }
    // current === "SCALE": downgrade
    return {
      kind: "downgradePaid",
      targetPlan: "PRO",
      showCurrentPlanBadge: false,
      ctaLabelKey: "billing.actions.confirmDowngrade",
    };
  }

  // card === "SCALE"
  if (current === "FREE") {
    return {
      kind: "upgradePaid",
      targetPlan: "SCALE",
      showCurrentPlanBadge: false,
      ctaLabelKey: "billing.actions.upgradeToScale",
    };
  }
  // current === "PRO": paid-to-paid upgrade
  return {
    kind: "upgradePaid",
    targetPlan: "SCALE",
    showCurrentPlanBadge: false,
    ctaLabelKey: "billing.actions.confirmUpgrade",
  };
};

export const planCardCtaState = ({
  card,
  current,
  permissions,
}: Input): PlanCardCtaState => {
  const base = resolveKind(card, current);
  if (base.kind === "currentPlan") {
    return { ...base, disabled: true };
  }
  if (!canChangePlan(permissions)) {
    return {
      ...base,
      disabled: true,
      disabledReasonKey: READONLY_REASON,
    };
  }
  return { ...base, disabled: false };
};
