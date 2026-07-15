import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { Icon, type IconName } from "./icon";
import { motion } from "./motion";

export type StatusKind =
  | "neutral"
  | "success"
  | "pending"
  | "pendingApproval"
  | "attention"
  | "conflict"
  | "offline"
  | "destructive";

type StatusProps = {
  kind: StatusKind;
  label: string;
  /** Fuller spoken form when the visible label has to stay short. */
  accessibilityLabel?: string;
  /** Glyph only — dense rows have no room for a label beside the metadata. */
  hideLabel?: boolean;
  /** Colored label with no glyph — the detail header's status line. */
  textOnly?: boolean;
};

// Delivery kinds carry a distinct glyph so the semantic role reads at a glance
// and never collides with the dots that mean guestlist, approval, or check-in.
// The reused kinds keep the restrained dot: `success` also means Approved, and
// `destructive` also means Declined, so a cloud or alert glyph would misread.
const KIND_ICON: Partial<Record<StatusKind, IconName>> = {
  pending: "cloud-upload-outline",
  attention: "alert-circle-outline",
  conflict: "git-compare-outline",
  offline: "cloud-offline-outline",
};

/** Compact dot-or-glyph + label. Restrained on purpose — no filled pills. */
export const Status = ({
  kind,
  label,
  accessibilityLabel,
  hideLabel = false,
  textOnly = false,
}: StatusProps) => {
  const { theme } = useTheme();
  const color = {
    neutral: theme.colors.mutedText,
    success: theme.colors.success,
    pending: theme.colors.pendingSync,
    pendingApproval: theme.colors.pendingApproval,
    attention: theme.colors.destructive,
    conflict: theme.colors.conflict,
    offline: theme.colors.offline,
    destructive: theme.colors.destructive,
  }[kind];
  const icon = KIND_ICON[kind];

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
      style={styles.container}
    >
      {textOnly ? null : (
        <Animated.View
          entering={motion.zoomIn}
          key={`${kind}:${icon ?? "dot"}`}
        >
          {icon ? (
            <Icon color={color} name={icon} size="sm" />
          ) : (
            <View style={[styles.dot, { backgroundColor: color }]} />
          )}
        </Animated.View>
      )}
      {hideLabel ? null : (
        <Text
          style={{
            color: textOnly ? color : theme.colors.secondaryText,
            fontSize: theme.fontSize.body,
          }}
        >
          {label}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: "center", flexDirection: "row", gap: 6 },
  dot: { borderRadius: 4, height: 8, width: 8 },
});
