import { Children, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";

/**
 * White grouped card for the auth forms: borderless input rows separated by
 * hairline dividers, per the login design.
 */
export const AuthCard = ({ children }: { children: ReactNode }) => {
  const { theme } = useTheme();
  const rows = Children.toArray(children);
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.lg,
        },
      ]}
    >
      {rows.map((row, index) => (
        // Static composition — order never changes at runtime.
        <View key={index}>
          {index > 0 ? (
            <View
              style={[styles.divider, { backgroundColor: theme.colors.border }]}
            />
          ) : null}
          <View style={styles.row}>{row}</View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { overflow: "hidden" },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  row: { justifyContent: "center", minHeight: 54, paddingHorizontal: 16 },
});
