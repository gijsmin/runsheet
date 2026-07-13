import { drizzle } from "drizzle-orm/expo-sqlite";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import { getRandomBytesAsync } from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import {
  deleteDatabaseSync,
  openDatabaseSync,
  type SQLiteDatabase,
} from "expo-sqlite";
import { initializeEncryptedSqlite } from "./encrypted-initialization";
import * as schema from "./schema";

/**
 * Driver-portable database handle: the app injects the expo-sqlite instance,
 * tests inject a better-sqlite3 instance running the same migrations. All
 * repositories and sync runners accept AppDb — only this module and the test
 * harness know which driver backs it.
 */
export type AppDb = BaseSQLiteDatabase<"sync", unknown, typeof schema>;

let instance: AppDb | null = null;
let nativeInstance: SQLiteDatabase | null = null;
let initialization: Promise<AppDb> | null = null;

const DATABASE_NAME = "runsheet.db";
const DATABASE_KEY_NAME = "runsheet.database-key.v1";

const bytesToHex = (bytes: Uint8Array): string =>
  [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");

const openEncryptedDatabase = async (): Promise<AppDb> => {
  const expoDb = await initializeEncryptedSqlite({
    readKey: () => SecureStore.getItemAsync(DATABASE_KEY_NAME),
    generateKey: async () => bytesToHex(await getRandomBytesAsync(32)),
    saveKey: (key) =>
      SecureStore.setItemAsync(DATABASE_KEY_NAME, key, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }),
    open: () =>
      openDatabaseSync(DATABASE_NAME, {
        enableChangeListener: false,
      }),
  });
  nativeInstance = expoDb;
  instance = drizzle(expoDb, { schema });
  return instance;
};

/** Initializes the encrypted device database before repositories are used. */
export const initializeDb = (): Promise<AppDb> => {
  if (instance) return Promise.resolve(instance);
  if (initialization) return initialization;
  initialization = openEncryptedDatabase().finally(() => {
    initialization = null;
  });
  return initialization;
};

export const getDb = (): AppDb => {
  if (!instance) throw new Error("Database has not been initialized");
  return instance;
};

/** Deletes the encrypted database and key after explicit user confirmation. */
export const resetLocalDatabase = async (): Promise<void> => {
  nativeInstance?.closeSync();
  nativeInstance = null;
  instance = null;
  initialization = null;
  deleteDatabaseSync(DATABASE_NAME);
  await SecureStore.deleteItemAsync(DATABASE_KEY_NAME);
};
