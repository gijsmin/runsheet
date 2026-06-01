import type { drizzle } from "drizzle-orm/postgres-js";
import type * as schema from "./schema";

export type Db = ReturnType<typeof drizzle<typeof schema>>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type DbClient = Db | Tx;
