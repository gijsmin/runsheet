import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "./motion";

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

/** Compact dot + label status. Restrained on purpose — no filled pills. */
export const Status = ({ kind, label }: StatusProps) => {
  const { theme } = useTheme();
  const dotColor = {
    neutral: theme.colors.mutedText,
    success: theme.colors.success,
    pending: theme.colors.pendingSync,
    conflict: theme.colors.conflict,
    offline: theme.colors.offline,
    destructive: theme.colors.destructive,
  }[kind];

  return (
    <View accessibilityLabel={label} style={styles.container}>
      <Animated.View
        entering={motion.zoomIn}
        key={kind}
        style={[styles.dot, { backgroundColor: dotColor }]}
      />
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
