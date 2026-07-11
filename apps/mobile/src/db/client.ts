import { drizzle } from "drizzle-orm/expo-sqlite";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import { openDatabaseSync } from "expo-sqlite";
import * as schema from "./schema";

/**
 * Driver-portable database handle: the app injects the expo-sqlite instance,
 * tests inject a better-sqlite3 instance running the same migrations. All
 * repositories and sync runners accept AppDb — only this module and the test
 * harness know which driver backs it.
 */
export type AppDb = BaseSQLiteDatabase<"sync", unknown, typeof schema>;

let instance: AppDb | null = null;

export const getDb = (): AppDb => {
  if (!instance) {
    const expoDb = openDatabaseSync("runsheet.db", {
      enableChangeListener: false,
    });
    expoDb.execSync("PRAGMA journal_mode = WAL");
    expoDb.execSync("PRAGMA foreign_keys = ON");
    instance = drizzle(expoDb, { schema });
  }
  return instance;
};
