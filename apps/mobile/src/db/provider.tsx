import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { registerAccountCacheBridge } from "@/auth/auth-provider";
import { devLog } from "@/lib/dev-log";
import { useTheme } from "@/theme/theme-provider";
import { loadAccountCache, saveAccountCache } from "./account-cache";
import { getDb } from "./client";
import { ensureAccountIsolation } from "./maintenance";
import migrations from "./migrations/migrations";

/**
 * Gates the app on local database readiness: migrations run before anything
 * renders (the native splash stays visible), and the auth provider's account
 * cache bridge is registered so offline launches hydrate from SQLite. The
 * bridge's save path enforces cross-account isolation.
 */
export const DbProvider = ({ children }: { children: ReactNode }) => {
  const { theme } = useTheme();
  const db = getDb();
  const { success, error } = useMigrations(
    // useMigrations is typed for the expo driver; AppDb is the same instance
    // behind the portable type.
    db as Parameters<typeof useMigrations>[0],
    migrations,
  );

  useEffect(() => {
    if (!success) return;
    registerAccountCacheBridge({
      load: async () => loadAccountCache(getDb()),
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
    devLog("db.migration_failed", { message: error.message });
    return (
      <View
        style={[styles.failure, { backgroundColor: theme.colors.background }]}
      >
        <Text
          style={{
            color: theme.colors.text,
            fontSize: theme.fontSize.heading,
            fontWeight: "600",
          }}
        >
          Local storage problem
        </Text>
        <Text
          style={[styles.failureDetail, { color: theme.colors.secondaryText }]}
        >
          The local database could not be upgraded. Reinstalling the app will
          reset local data.
        </Text>
      </View>
    );
  }

  // Splash screen remains visible until migrations complete.
  if (!success) return null;
  return children;
};

const styles = StyleSheet.create({
  failure: {
    alignItems: "center",
    flex: 1,
    gap: 8,
    justifyContent: "center",
    padding: 32,
  },
  failureDetail: { textAlign: "center" },
});
