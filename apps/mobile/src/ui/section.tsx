import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "./motion";

type SectionProps = {
  title?: string;
  children: ReactNode;
  /** Tighter gap below — for sheets stacking several groups in one scroll. */
  compact?: boolean;
  /** Control on the title line (e.g. Add). Needs a title to sit beside. */
  action?: ReactNode;
};

/** Grouped block of related rows/controls with an optional uppercase caption title. */
export const Section = ({
  title,
  children,
  compact = false,
  action,
}: SectionProps) => {
  const { theme } = useTheme();
  return (
    <Animated.View
      entering={motion.riseIn}
      style={compact ? styles.compactContainer : styles.container}
    >
      {title ? (
        <View style={styles.header}>
          <Text
            style={[
              styles.title,
              {
                color: theme.colors.mutedText,
                fontSize: theme.fontSize.small,
              },
            ]}
          >
            {title.toUpperCase()}
          </Text>
          {action}
        </View>
      ) : null}
      <Animated.View
        style={[
          styles.body,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.lg,
          },
        ]}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  body: { borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  compactContainer: { marginBottom: 12 },
  container: { marginBottom: 20 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  title: {
    fontWeight: "600",
    letterSpacing: 0.4,
    marginLeft: 4,
  },
});
