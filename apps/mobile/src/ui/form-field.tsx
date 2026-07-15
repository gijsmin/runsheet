import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "./motion";

type FormFieldProps = {
  label: string;
  error?: string | undefined;
  children: ReactNode;
  /** Hairline under the field — all but the last field of a form group. */
  separator?: boolean;
};

/** Label + control + error message grouping for form inputs. */
export const FormField = ({
  label,
  error,
  children,
  separator = false,
}: FormFieldProps) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.container,
        separator && {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <Text
        style={{
          color: theme.colors.mutedText,
          fontSize: theme.fontSize.caption,
          fontWeight: "400",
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
  container: { marginBottom: 16, paddingBottom: 4 },
});
