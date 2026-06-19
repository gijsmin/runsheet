import type { Faker } from "@faker-js/faker";
import type { Repositories, Tx } from "../../index";
import type { SeedClock } from "./clock";

/** The user the seed attributes every action to (the activity-log actor). */
export type SeedActor = { userId: string; label: string };

/**
 * Everything a blueprint builder needs: the transaction (for backdating), the
 * transaction-bound repos, the simulated clock, a seeded faker, and the
 * workspace + actor.
 */
export type SeedContext = {
  db: Tx;
  repos: Repositories;
  clock: SeedClock;
  faker: Faker;
  workspaceId: string;
  actor: SeedActor;
};
