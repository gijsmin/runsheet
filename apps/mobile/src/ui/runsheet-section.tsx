import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";

type RunsheetSectionProps = {
  title?: string;
  children: ReactNode;
};

/** Grouped block of related rows/controls with an optional uppercase caption title. */
export const RunsheetSection = ({ title, children }: RunsheetSectionProps) => {
  const { theme } = useTheme();
  return (
    <View style={styles.container}>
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
  container: { marginBottom: 20 },
  title: {
    fontWeight: "600",
    letterSpacing: 0.4,
    marginBottom: 6,
    marginLeft: 4,
  },
});
