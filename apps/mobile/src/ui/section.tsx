import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { motion } from "./motion";
import { AppText } from "./text";

type SectionProps = {
  title?: string;
  children: ReactNode;
  /** Tighter gap below — for sheets stacking several groups in one scroll. */
  compact?: boolean;
  /** Control on the title line (e.g. Add). Needs a title to sit beside. */
  action?: ReactNode;
};

/**
 * Grouped block of related rows/controls: sentence-case muted caption with an
 * optional inline action, flat body (rows draw their own hairline separators).
 */
export const Section = ({
  title,
  children,
  compact = false,
  action,
}: SectionProps) => {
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
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  compactContainer: { marginBottom: 16 },
  container: { marginBottom: 28 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    minHeight: 28,
  },
});
