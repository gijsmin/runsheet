import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Icon, type IconName } from "./icon";

type StatusKind =
  | "neutral"
  | "success"
  | "pending"
  | "conflict"
  | "offline"
  | "destructive";

type StatusProps = {
  kind: StatusKind;
  label: string;
};

// Sync-lifecycle kinds carry a glyph so the state reads at a glance ("waiting to
// save" is a queued upload, not just an amber dot). The reused kinds keep the
// restrained dot: success also means Approved/Checked-in, destructive also means
// Declined, so a cloud/upload glyph would misread there.
const KIND_ICON: Partial<Record<StatusKind, IconName>> = {
  pending: "cloud-upload-outline",
  conflict: "git-compare-outline",
  offline: "cloud-offline-outline",
};

/** Compact dot-or-glyph + label status. Restrained on purpose — no filled pills. */
export const Status = ({ kind, label }: StatusProps) => {
  const { theme } = useTheme();
  const color = {
    neutral: theme.colors.mutedText,
    success: theme.colors.success,
    pending: theme.colors.pendingSync,
    conflict: theme.colors.conflict,
    offline: theme.colors.offline,
    destructive: theme.colors.destructive,
  }[kind];
  const icon = KIND_ICON[kind];

  return (
    <View accessibilityLabel={label} style={styles.container}>
      {icon ? (
        <Icon color={color} name={icon} size="sm" />
      ) : (
        <View style={[styles.dot, { backgroundColor: color }]} />
      )}
      <Text
        style={{
          color: theme.colors.secondaryText,
          fontSize: theme.fontSize.caption,
        }}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: "center", flexDirection: "row", gap: 6 },
  dot: { borderRadius: 4, height: 8, width: 8 },
});
