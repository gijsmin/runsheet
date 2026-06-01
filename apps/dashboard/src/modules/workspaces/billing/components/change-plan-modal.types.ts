import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";

export type BillingInterval = "MONTHLY" | "YEARLY";

export type ChangePlanModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  plans: readonly PlanCatalogEntry[];
  currentPlan: PlanCatalogEntry | null;
  targetPlan: PlanCatalogEntry | null;
  onTargetPlanChange: (planKey: PlanKey) => void;
  currentInterval: BillingInterval | null;
  initialInterval?: BillingInterval | null;
  onSuccess: () => void;
};

export type PlanOptionRowProps = {
  plan: PlanCatalogEntry;
  interval: BillingInterval;
  state: {
    isCurrent: boolean;
    isSelected: boolean;
    selectable: boolean;
  };
  showMostPopular: boolean;
  showOverLimits: boolean;
  compact: boolean;
  onSelect: (planKey: PlanKey) => void;
};
