export type EncryptedSqliteHandle = {
  execSync: (sql: string) => void;
  getFirstSync: (sql: string) => unknown;
  closeSync: () => void;
};

type EncryptedSqliteDependencies<T extends EncryptedSqliteHandle> = {
  readKey: () => Promise<string | null>;
  generateKey: () => Promise<string>;
  saveKey: (key: string) => Promise<void>;
  open: () => T;
};

const DATABASE_KEY_PATTERN = /^[0-9a-f]{64}$/;

/**
 * Opens SQLCipher in the only safe order: obtain/persist key, open, key the
 * handle immediately, prove cipher access, then enable WAL and foreign keys.
 */
export const initializeEncryptedSqlite = async <
  T extends EncryptedSqliteHandle,
>(
  dependencies: EncryptedSqliteDependencies<T>,
): Promise<T> => {
  const stored = await dependencies.readKey();
  const key = stored ?? (await dependencies.generateKey());
  if (!DATABASE_KEY_PATTERN.test(key)) {
    throw new Error("Stored database key is invalid");
  }
  if (stored === null) await dependencies.saveKey(key);

  const database = dependencies.open();
  try {
    database.execSync(`PRAGMA key = "x'${key}'"`);
    const cipher = database.getFirstSync("PRAGMA cipher_version") as Record<
      string,
      string
    > | null;
    if (!cipher || Object.values(cipher).every((value) => value.length === 0)) {
      throw new Error("SQLCipher is unavailable in this app build");
    }
    database.getFirstSync("SELECT count(*) FROM sqlite_master");
    database.execSync("PRAGMA journal_mode = WAL");
    database.execSync("PRAGMA foreign_keys = ON");
    return database;
  } catch (cause) {
    database.closeSync();
    throw cause;
  }
};
