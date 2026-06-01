import {
  canChangePlan,
  canManageBilling,
  canOpenBillingPortal,
  canViewBilling,
} from "@/lib/permissions";

type ActionState =
  | { enabled: true }
  | { enabled: false; disabledReasonKey: string };

export type BillingActionRowState = {
  changePlan: ActionState;
  manageBilling: ActionState;
  updatePaymentMethod: ActionState;
  scheduleDowngrade: ActionState;
  reactivate: ActionState;
};

const READONLY_REASON_KEY = "billing.readonly.helper";

/**
 * Returns true when the viewer can see billing but cannot perform any
 * management action. This is the Admin role's canonical state in MVP.
 */
export const isReadOnlyBillingViewer = (
  permissionKeys: readonly string[],
): boolean => {
  if (!canViewBilling(permissionKeys)) return false;
  if (canChangePlan(permissionKeys)) return false;
  if (canOpenBillingPortal(permissionKeys)) return false;
  if (canManageBilling(permissionKeys)) return false;
  return true;
};

/**
 * Returns the per-button enabled/disabled state for the billing settings
 * actions row. Frontend gates are convenience-only; backend mutations always
 * re-check the permission.
 */
export const classifyBillingActionRow = (
  permissionKeys: readonly string[],
): BillingActionRowState => {
  const readOnly = isReadOnlyBillingViewer(permissionKeys);
  const reasonKey = READONLY_REASON_KEY;

  const enabledIf = (predicate: boolean): ActionState =>
    readOnly || !predicate
      ? { enabled: false, disabledReasonKey: reasonKey }
      : { enabled: true };

  return {
    changePlan: enabledIf(canChangePlan(permissionKeys)),
    manageBilling: enabledIf(canOpenBillingPortal(permissionKeys)),
    updatePaymentMethod: enabledIf(canOpenBillingPortal(permissionKeys)),
    scheduleDowngrade: enabledIf(canChangePlan(permissionKeys)),
    reactivate: enabledIf(canChangePlan(permissionKeys)),
  };
};
