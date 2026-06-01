import type { CreateAssignedItemInput } from "@runsheet/database";

/**
 * Expands one assignment into one row per unit (spec 0029: `quantity` >= 1, one
 * row = one unit). Every row is identical to `base` — same item, event date, and
 * `approved` status. `quantity` is already validated by `assignItemInputSchema`.
 */
export const buildAssignedItemRows = (
  base: CreateAssignedItemInput,
  quantity: number,
): CreateAssignedItemInput[] => Array.from({ length: quantity }, () => base);
