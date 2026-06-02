import type { DbClient } from "../types";
import { createItemsOrderingRepository } from "./items/ordering";
import { createItemsReadRepository } from "./items/read";
import { createItemsWriteRepository } from "./items/write";

export type {
  CreateItemInput,
  ListItemsFilter,
  UpdateItemInput,
} from "./items/types";

export type ItemsRepository = ReturnType<typeof createItemsRepository>;

/** Repository factory for the `items` table. */
export const createItemsRepository = (db: DbClient) => ({
  ...createItemsWriteRepository(db),
  ...createItemsReadRepository(db),
  ...createItemsOrderingRepository(db),
});
