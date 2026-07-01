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
  if (!permissionKeys.includes("workspace.billing.view")) return false;
  if (permissionKeys.includes("workspace.billing.change_plan")) return false;
  if (permissionKeys.includes("workspace.billing.open_portal")) return false;
  if (permissionKeys.includes("workspace.billing.manage")) return false;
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
    changePlan: enabledIf(
      permissionKeys.includes("workspace.billing.change_plan"),
    ),
    manageBilling: enabledIf(
      permissionKeys.includes("workspace.billing.open_portal"),
    ),
    updatePaymentMethod: enabledIf(
      permissionKeys.includes("workspace.billing.open_portal"),
    ),
    scheduleDowngrade: enabledIf(
      permissionKeys.includes("workspace.billing.change_plan"),
    ),
    reactivate: enabledIf(
      permissionKeys.includes("workspace.billing.change_plan"),
    ),
  };
};
