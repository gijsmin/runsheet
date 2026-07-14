import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import {
  describeSyncStatus,
  SYNC_BANNER_LABELS,
  useSyncStatus,
} from "./sync-status-store";

/**
 * Compact persistent sync state line. Never blocks the screen — local search
 * and navigation stay usable whatever the network is doing.
 */
export const SyncBanner = () => {
  const { theme } = useTheme();
  const status = useSyncStatus();
  const state = describeSyncStatus(status);

  if (state === "upToDate") return null;

  const color = {
    offline: theme.colors.offline,
    authenticationPaused: theme.colors.warning,
    poorConnection: theme.colors.warning,
    syncing: theme.colors.accent,
    pending: theme.colors.pendingSync,
    failed: theme.colors.destructive,
    conflict: theme.colors.conflict,
    upToDate: theme.colors.success,
  }[state];

  const detail =
    state === "syncing" && status.phase === "pushing"
      ? " · saving changes"
      : state === "syncing" && status.phase === "pulling"
        ? " · downloading updates"
        : state === "pending" && status.pendingCount > 0
          ? ` · ${status.pendingCount} ${status.pendingCount === 1 ? "change" : "changes"}`
          : "";

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.banner, { backgroundColor: theme.colors.subtleSurface }]}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text
        style={{
          color: theme.colors.secondaryText,
          fontSize: theme.fontSize.small,
        }}
      >
        {SYNC_BANNER_LABELS[state]}
        {detail}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  dot: { borderRadius: 3, height: 6, width: 6 },
});
