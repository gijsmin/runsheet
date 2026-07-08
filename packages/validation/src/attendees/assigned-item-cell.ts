import { z } from "zod";

/** Review a cell's pending request: approve the first N pending, decline the rest. */
export const reviewAssignedItemCellInputSchema = z.object({
  attendeeId: z.string().min(1),
  itemId: z.string().min(1),
  eventDateId: z.string().min(1).nullish(),
  approveQuantity: z.number().int().min(0).max(250),
});
export type ReviewAssignedItemCellInput = z.infer<
  typeof reviewAssignedItemCellInputSchema
>;

/** Set a cell's approved quantity; the executor reconciles reuse/create/revoke. */
export const setAssignedItemCellApprovedQuantityInputSchema = z.object({
  attendeeId: z.string().min(1),
  itemId: z.string().min(1),
  eventDateId: z.string().min(1).nullish(),
  quantity: z.number().int().min(0).max(250),
});
export type SetAssignedItemCellApprovedQuantityInput = z.infer<
  typeof setAssignedItemCellApprovedQuantityInputSchema
>;
