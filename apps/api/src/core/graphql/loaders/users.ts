import type { User } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createNullableByIdLoader } from "./utils";

/** Batches user lookups by id; missing keys resolve to null. */
export const createUserByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, User | null> =>
  createNullableByIdLoader((ids) => deps.repos.users.findByIds({ ids }));
