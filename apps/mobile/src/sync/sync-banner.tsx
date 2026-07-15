import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "@/ui/motion";
import {
  describeSyncStatus,
  SYNC_BANNER_LABELS,
  type SyncBannerState,
  useSyncStatus,
} from "./sync-status-store";

/**
 * A healthy save is silent: the local write already succeeded, and reporting a
 * sub-second background delivery is noise. The banner speaks only when the
 * operator can act — or must.
 */
const SPEAKS_UP: ReadonlySet<SyncBannerState> = new Set([
  "offline",
  "authenticationPaused",
  "poorConnection",
  "failed",
  "conflict",
]);

/** Compact persistent sync line. Never blocks the screen — the list stays usable. */
export const SyncBanner = () => {
  const { theme } = useTheme();
  const status = useSyncStatus();
  const state = describeSyncStatus(status);

  if (!SPEAKS_UP.has(state)) return null;

  const color = {
    offline: theme.colors.offline,
    authenticationPaused: theme.colors.warning,
    poorConnection: theme.colors.pendingSync,
    syncing: theme.colors.accent,
    pending: theme.colors.pendingSync,
    failed: theme.colors.destructive,
    conflict: theme.colors.conflict,
    upToDate: theme.colors.success,
  }[state];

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
