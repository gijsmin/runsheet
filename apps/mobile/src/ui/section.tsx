import type { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "./motion";

type SectionProps = {
  title?: string;
  children: ReactNode;
};

/** Grouped block of related rows/controls with an optional uppercase caption title. */
export const Section = ({ title, children }: SectionProps) => {
  const { theme } = useTheme();
  return (
    <Animated.View entering={motion.riseIn} style={styles.container}>
      {title ? (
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
  container: { marginBottom: 20 },
  title: {
    fontWeight: "600",
    letterSpacing: 0.4,
    marginBottom: 6,
    marginLeft: 4,
  },
});
