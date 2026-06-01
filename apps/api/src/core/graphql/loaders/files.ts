import type { File } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createNullableByIdLoader } from "./utils";

/** Batches file lookups by id; missing keys resolve to null. */
export const createFileByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, File | null> =>
  createNullableByIdLoader((ids) => deps.repos.files.findByIds({ ids }));
