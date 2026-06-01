/**
 * The set of plan keys the dashboard consumes. Matches the server-side
 * `PlanKey` enum in `apps/api/src/modules/billing/plan-catalog.ts` (which
 * uses lowercase strings on the wire); the dashboard uses uppercase because
 * GraphQL enum values surface that way.
 */
export type PlanKey = "FREE" | "PRO" | "SCALE" | "ENTERPRISE";
