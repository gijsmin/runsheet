import { z } from "zod";

const ASSIGN_ITEM_QUANTITY_MAX = 250;

/**
 * Assign-time approval intent (API language). Maps to the stored
 * `assigned_item.status`: `PENDING_REVIEW` → `pending`, `APPROVED` → `approved`.
 * Defaults to `PENDING_REVIEW` (review-first); `APPROVED` requires `item.approve`
 * in addition to `item.assign`, enforced in the resolver.
 */
export const assignItemApprovalIntentValues = [
  "PENDING_REVIEW",
  "APPROVED",
] as const;
export type AssignItemApprovalIntent =
  (typeof assignItemApprovalIntentValues)[number];

/**
 * Input for `assignItem`. One row is created per unit; `quantity` (>=1) expands
 * to N rows in the resolver. `approvalIntent` decides the new rows' status and
 * defaults to `PENDING_REVIEW`.
 */
export const assignItemInputSchema = z
  .object({
    itemId: z.uuid(),
    eventDateId: z.uuid().optional(),
    quantity: z.number().int().min(1).max(ASSIGN_ITEM_QUANTITY_MAX).default(1),
    approvalIntent: z
      .enum(assignItemApprovalIntentValues)
      .default("PENDING_REVIEW"),
  })
  .strict();

export type AssignItemInput = z.infer<typeof assignItemInputSchema>;
