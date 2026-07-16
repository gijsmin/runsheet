import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "./motion";
import { AppText } from "./text";

type SectionProps = {
  title?: string;
  children: ReactNode;
  /** Tighter gap below — for sheets stacking several groups in one scroll. */
  compact?: boolean;
  /** Control on the title line (e.g. Add). Needs a title to sit beside. */
  action?: ReactNode;
  /**
   * Skip the white inset card, leaving a flat body — for children that carry
   * their own surface (segmented controls, banners with a tinted fill).
   */
  bare?: boolean;
  /** Muted explanatory line under the card (iOS grouped-section footer). */
  footer?: string;
};

/**
 * Grouped block of related rows/controls: sentence-case muted caption with an
 * optional inline action above a white inset card on the grouped background
 * (rows draw their own hairline separators inside it).
 */
export const Section = ({
  title,
  children,
  compact = false,
  action,
  bare = false,
  footer,
}: SectionProps) => {
  const { theme } = useTheme();
  return (
    <Animated.View
      entering={motion.riseIn}
      style={compact ? styles.compactContainer : styles.container}
    >
      {title ? (
        <View style={styles.header}>
          <AppText color="mutedText" variant="sectionTitle">
            {title}
          </AppText>
          {action}
        </View>
      ) : null}
      {bare ? (
        children
      ) : (
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          {children}
        </View>
      )}
      {footer ? (
        <View style={styles.footer}>
          <AppText color="secondaryText" variant="caption">
            {footer}
          </AppText>
        </View>
      ) : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    paddingHorizontal: 16,
  },
  compactContainer: { marginBottom: 16 },
  container: { marginBottom: 28 },
  footer: { paddingHorizontal: 8, paddingTop: 8 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
    minHeight: 28,
    paddingHorizontal: 8,
  },
});
