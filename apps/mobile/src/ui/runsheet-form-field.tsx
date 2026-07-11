import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";

type RunsheetFormFieldProps = {
  label: string;
  error?: string | undefined;
  children: ReactNode;
};

/** Label + control + error message grouping for form inputs. */
export const RunsheetFormField = ({
  label,
  error,
  children,
}: RunsheetFormFieldProps) => {
  const { theme } = useTheme();
  return (
    <View style={styles.container}>
      <Text
        style={{
          color: theme.colors.secondaryText,
          fontSize: theme.fontSize.caption,
          fontWeight: "500",
          marginBottom: 6,
        }}
      >
        {label}
      </Text>
      {children}
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{
            color: theme.colors.destructive,
            fontSize: theme.fontSize.caption,
            marginTop: 4,
          }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
});
