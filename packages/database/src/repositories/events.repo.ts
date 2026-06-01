import type { DbClient } from "../types";
import { createEventConnectionRepository } from "./events/connection";
import { createEventCoreRepository } from "./events/core";

export type EventsRepository = ReturnType<typeof createEventsRepository>;

/** Repository factory for the `events` table. */
export const createEventsRepository = (db: DbClient) => ({
  ...createEventCoreRepository(db),
  ...createEventConnectionRepository(db),
});
