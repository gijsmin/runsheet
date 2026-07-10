import Storage from "expo-sqlite/kv-store";

/**
 * Small synchronous key-value store for non-sensitive preferences (theme,
 * active workspace). Backed by its own SQLite file — never used for
 * credentials (those live in SecureStore) or domain data (main database).
 */
export const kv = {
  get: (key: string): string | null => Storage.getItemSync(key),
  set: (key: string, value: string): void => {
    Storage.setItemSync(key, value);
  },
  remove: (key: string): void => {
    Storage.removeItemSync(key);
  },
};

export const KV_KEYS = {
  themePreference: "runsheet.themePreference",
  activeWorkspace: "runsheet.activeWorkspace",
} as const;
