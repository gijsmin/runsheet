import { z } from "zod";

const ASSIGN_ITEM_QUANTITY_MAX = 250;

/**
 * Input for `assignItem`. One row is created per unit; `quantity` (>=1) expands
 * to N rows in the resolver. Status is server-set to `approved`; never an input.
 */
export const assignItemInputSchema = z
  .object({
    itemId: z.uuid(),
    eventDateId: z.uuid().optional(),
    quantity: z.number().int().min(1).max(ASSIGN_ITEM_QUANTITY_MAX).default(1),
  })
  .strict();

export type AssignItemInput = z.infer<typeof assignItemInputSchema>;
