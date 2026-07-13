import { reloadAppAsync } from "expo";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { resetLocalDatabase } from "./client";

type LocalStorageRecoveryProps = {
  canReset: boolean;
  onRetry?: () => void;
};

/** Recovery screen for encrypted database, migration, or SecureStore failures. */
export const LocalStorageRecovery = ({
  canReset,
  onRetry,
}: LocalStorageRecoveryProps) => {
  const { theme } = useTheme();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  const confirmReset = () => {
    Alert.alert(
      "Reset local data?",
      "Downloaded attendees and unsynced changes on this device will be deleted. Server data is not affected.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset local data",
          style: "destructive",
          onPress: () => {
            setBusy(true);
            void resetLocalDatabase()
              .then(() => reloadAppAsync("Local data reset"))
              .finally(() => setBusy(false));
          },
        },
      ],
    );
  };

  return (
    <View
      accessibilityRole="alert"
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Local storage problem
      </Text>
      <Text style={[styles.detail, { color: theme.colors.secondaryText }]}>
        Runsheet could not securely open its local data. Retry first; reset only
        if the problem continues.
      </Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={onRetry}
          style={[styles.button, { backgroundColor: theme.colors.accent }]}
        >
          <Text style={{ color: theme.colors.onAccent }}>Try again</Text>
        </Pressable>
      ) : null}
      {canReset ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={confirmReset}
          style={[
            styles.button,
            { borderColor: theme.colors.destructive, borderWidth: 1 },
          ]}
        >
          <Text style={{ color: theme.colors.destructive }}>
            Reset local data
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flex: 1,
    gap: 16,
    justifyContent: "center",
    padding: 32,
  },
  title: { fontSize: 20, fontWeight: "600" },
  detail: { lineHeight: 20, textAlign: "center" },
  button: {
    alignItems: "center",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 180,
    paddingHorizontal: 16,
  },
});
