import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";

type SectionProps = {
  title?: string;
  children: ReactNode;
  /** Tighter gap below — for sheets stacking several groups in one scroll. */
  compact?: boolean;
};

/** Grouped block of related rows/controls with an optional uppercase caption title. */
export const Section = ({ title, children, compact = false }: SectionProps) => {
  const { theme } = useTheme();
  return (
    <View style={compact ? styles.compactContainer : styles.container}>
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
      <View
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
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  body: { borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  compactContainer: { marginBottom: 12 },
  container: { marginBottom: 20 },
  title: {
    fontWeight: "600",
    letterSpacing: 0.4,
    marginBottom: 6,
    marginLeft: 4,
  },
});
