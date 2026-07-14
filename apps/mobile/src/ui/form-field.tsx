import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "./motion";

type FormFieldProps = {
  label: string;
  error?: string | undefined;
  children: ReactNode;
};

/** Label + control + error message grouping for form inputs. */
export const FormField = ({ label, error, children }: FormFieldProps) => {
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
        <Animated.Text
          accessibilityLiveRegion="polite"
          entering={motion.settleIn}
          exiting={motion.fadeOut}
          key={error}
          style={{
            color: theme.colors.destructive,
            fontSize: theme.fontSize.caption,
            marginTop: 4,
          }}
        >
          {error}
        </Animated.Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
});
