import type { ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { darkColors, lightColors } from "@/theme/tokens";

/** Safe root/route recovery that never exposes exception text or identifiers. */
export const AppErrorBoundary = ({ retry }: ErrorBoundaryProps) => {
  const dark = useColorScheme() === "dark";
  const colors = dark ? darkColors : lightColors;

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <View
      accessibilityRole="alert"
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        Something went wrong
      </Text>
      <Text style={[styles.detail, { color: colors.secondaryText }]}>
        This screen could not be loaded safely. Try again; your queued changes
        remain on this device.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={retry}
        style={[styles.button, { backgroundColor: colors.accent }]}
      >
        <Text style={[styles.buttonLabel, { color: colors.onAccent }]}>
          Try again
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 160,
    paddingHorizontal: 16,
  },
  buttonLabel: { fontWeight: "600" },
  container: {
    alignItems: "center",
    flex: 1,
    gap: 16,
    justifyContent: "center",
    padding: 32,
  },
  detail: { lineHeight: 20, textAlign: "center" },
  title: { fontSize: 20, fontWeight: "600" },
});
