import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "@/ui/motion";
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
    poorConnection: theme.colors.warning,
    syncing: theme.colors.accent,
    pending: theme.colors.pendingSync,
    failed: theme.colors.destructive,
    conflict: theme.colors.conflict,
    upToDate: theme.colors.success,
  }[state];

  const detail =
    state === "syncing" && status.progress
      ? ` · page ${status.progress.page}${
          status.progress.totalCount !== null
            ? ` of ~${Math.max(1, Math.ceil(status.progress.totalCount / 100))}`
            : ""
        }`
      : state === "pending" && status.pendingCount > 0
        ? ` · ${status.pendingCount} queued`
        : "";

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      entering={motion.settleIn}
      key={state}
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
    </Animated.View>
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
