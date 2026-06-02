import type { DbClient } from "../types";
import { createGuestlistOrderingRepository } from "./guestlists/ordering";
import { createGuestlistReadRepository } from "./guestlists/read";
import { createGuestlistWriteRepository } from "./guestlists/write";

export type {
  CreateGuestlistInput,
  LargestEventGuestlistCount,
  ListGuestlistsFilter,
  UpdateGuestlistInput,
} from "./guestlists/types";

export type GuestlistsRepository = ReturnType<
  typeof createGuestlistsRepository
>;

/** Repository factory for the `guestlists` table. */
export const createGuestlistsRepository = (db: DbClient) => ({
  ...createGuestlistWriteRepository(db),
  ...createGuestlistReadRepository(db),
  ...createGuestlistOrderingRepository(db),
});
