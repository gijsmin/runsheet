import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import type { ReactNode } from "react";
import { useLayoutEffect } from "react";
import { registerAccountCacheBridge } from "@/auth/auth-provider";
import { devLog } from "@/lib/dev-log";
import { loadAccountCache, saveAccountCache } from "./account-cache";
import { getDb } from "./client";
import { ensureAccountIsolation } from "./maintenance";
import migrations from "./migrations/migrations";
import { LocalStorageRecovery } from "./recovery";

/**
 * Gates the app on local database readiness: migrations run before anything
 * renders (the native splash stays visible), and the auth provider's account
 * cache bridge is registered so offline launches hydrate from SQLite. The
 * bridge's save path enforces cross-account isolation.
 */
export const DbProvider = ({ children }: { children: ReactNode }) => {
  const db = getDb();
  const { success, error } = useMigrations(
    // useMigrations is typed for the expo driver; AppDb is the same instance
    // behind the portable type.
    db as Parameters<typeof useMigrations>[0],
    migrations,
  );

  useLayoutEffect(() => {
    if (!success) return;
    registerAccountCacheBridge({
      load: async (userId) => loadAccountCache(getDb(), userId),
      save: async (data) => {
        const database = getDb();
        const wiped = ensureAccountIsolation(database, data.user.id);
        if (wiped) devLog("db.account_isolation_wipe", {});
        saveAccountCache(database, data);
      },
    });
    return () => registerAccountCacheBridge(null);
  }, [success]);

  if (error) {
    devLog("db.migration_failed", {});
    return <LocalStorageRecovery canReset />;
  }

  // Splash screen remains visible until migrations complete.
  if (!success) return null;
  return children;
};
