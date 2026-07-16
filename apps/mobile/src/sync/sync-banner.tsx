import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { Icon, type IconName } from "@/ui/icon";
import { motion } from "@/ui/motion";
import { AppText } from "@/ui/text";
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

const ICONS: Partial<Record<SyncBannerState, IconName>> = {
  offline: "cloud-outline",
  poorConnection: "cloud-offline-outline",
  authenticationPaused: "key-outline",
  failed: "alert-circle-outline",
  conflict: "alert-circle-outline",
};

/**
 * Rounded callout above the roster (between search and the count line).
 * Amber for connectivity states, red for states needing a decision. Never
 * blocks the screen — the list stays usable.
 */
export const SyncBanner = () => {
  const { theme } = useTheme();
  const status = useSyncStatus();
  const state = describeSyncStatus(status);

  if (!SPEAKS_UP.has(state)) return null;

  const attention = state === "failed" || state === "conflict";
  const fill = attention
    ? theme.colors.conflictSubtle
    : theme.colors.pendingApprovalSubtle;
  const tone = attention ? theme.colors.conflict : theme.colors.pendingApproval;

  // One string per state ("lead · detail") stays the single copy source for
  // this banner and the Saved-data screen; only the banner bolds the lead.
  const [lead, ...rest] = SYNC_BANNER_LABELS[state].split(" · ");
  const detail = rest.join(" · ");

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      entering={motion.settleIn}
      key={state}
      style={[
        styles.banner,
        { backgroundColor: fill, borderRadius: theme.radius.md },
      ]}
    >
      <Icon color={tone} name={ICONS[state] ?? "cloud-outline"} size="sm" />
      <AppText numberOfLines={1} style={{ color: tone }} variant="caption">
        <AppText style={[styles.lead, { color: tone }]} variant="caption">
          {lead}
        </AppText>
        {detail ? ` · ${detail}` : null}
      </AppText>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  banner: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  lead: { fontWeight: "600" },
});
