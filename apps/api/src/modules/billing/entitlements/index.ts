// A few exports below are intentionally retained ahead of the billing features
// that will consume them; @public marks them so the dead-code guard skips them.
/** @public */
export {
  canCreateActiveEvent,
  type LimitCheckResult,
} from "./can-create-active-event";
/** @public */
export { canCreateGuestlist } from "./can-create-guestlist";
export { canInviteWorkspaceUser } from "./can-invite-workspace-user";
/** @public */
export {
  canPublishEvent,
  type PublishEventLimitCheck,
} from "./can-publish-event";
/** @public */
export { canSubmitOrder } from "./can-submit-order";
/** @public */
export {
  assertPlanLimitAllowed,
  createPlanLimitExceededError,
} from "./errors";
/** @public */
export {
  type AttendeeSoftLimitStatus,
  getAttendeeSoftLimitStatus,
} from "./get-attendee-soft-limit-status";
export { hasFeature } from "./has-feature";
/** @public */
export {
  collectLimitViolations,
  getWorkspaceBillingPlanState,
  getWorkspaceLimitUsage,
  type LimitViolation,
  type ResourceKey,
  recomputeOverLimit,
  type WorkspaceLimitUsage,
} from "./limit-usage";
/** @public */
export {
  type PlanDowngradeOverrun,
  planDowngradeOverrun,
} from "./plan-downgrade-overrun";
