import { z } from "zod";

/** Review a cell's pending request: approve the first N pending, decline the rest. */
export const reviewCellInputSchema = z.object({
  attendeeId: z.string().min(1),
  itemId: z.string().min(1),
  eventDateId: z.string().min(1).nullish(),
  approveQuantity: z.number().int().min(0).max(250),
});
export type ReviewCellInput = z.infer<typeof reviewCellInputSchema>;

/** Set a cell's approved quantity; the executor reconciles reuse/create/revoke. */
export const setCellQuantityInputSchema = z.object({
  attendeeId: z.string().min(1),
  itemId: z.string().min(1),
  eventDateId: z.string().min(1).nullish(),
  quantity: z.number().int().min(0).max(250),
});
export type SetCellQuantityInput = z.infer<typeof setCellQuantityInputSchema>;
