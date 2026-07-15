import { z } from "zod";

const ASSIGN_ITEM_QUANTITY_MAX = 250;

/**
 * Assign-time approval intent (API language). Maps to the stored
 * `assigned_item.status`: `PENDING_REVIEW` → `pending`, `APPROVED` → `approved`.
 * Optional: when omitted the resolver applies a permission-aware default
 * (`approved` when the caller holds `item.approve`, otherwise `pending`).
 * `APPROVED` requires `item.approve` in addition to `item.assign`, enforced in
 * the resolver.
 */
const assignItemApprovalIntentValues = ["PENDING_REVIEW", "APPROVED"] as const;

/**
 * Input for `assignItem`. One row is created per unit; `quantity` (>=1) expands
 * to N rows in the resolver. `approvalIntent` decides the new rows' status; when
 * omitted, the resolver picks the permission-aware default — so it is `optional`
 * here (no schema default) to keep "omitted" distinguishable from an explicit
 * `PENDING_REVIEW`.
 *
 * `clientOperationId` makes a retry safe. Every other item mutation is either a
 * no-op at its target status or skips ineligible rows, so a blind replay is
 * harmless; an assign without a dedupe key would create a second set of copies.
 */
export const assignItemInputSchema = z
  .object({
    itemId: z.uuid(),
    eventDateId: z.uuid().optional(),
    quantity: z.number().int().min(1).max(ASSIGN_ITEM_QUANTITY_MAX).default(1),
    approvalIntent: z.enum(assignItemApprovalIntentValues).optional(),
    clientOperationId: z.uuid().optional(),
  })
  .strict();

export type AssignItemInput = z.infer<typeof assignItemInputSchema>;
