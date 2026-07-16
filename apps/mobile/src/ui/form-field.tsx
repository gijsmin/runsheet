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
  /**
   * iOS form row: label on the left, control beside it — for fields living
   * inside a white Section card. Default keeps the stacked label-above look.
   */
  inline?: boolean;
};

/** Label + control + error message grouping for form inputs. */
export const FormField = ({
  label,
  error,
  children,
  separator = false,
  inline = false,
}: FormFieldProps) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        inline ? styles.inlineContainer : styles.container,
        separator && {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      {inline ? (
        <View style={styles.inlineRow}>
          <Text
            style={[
              styles.inlineLabel,
              {
                color: theme.colors.text,
                fontSize: theme.fontSize.body,
              },
            ]}
          >
            {label}
          </Text>
          <View style={styles.inlineControl}>{children}</View>
        </View>
      ) : (
        <>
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
        </>
      )}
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
            ...(inline ? { paddingBottom: 8 } : {}),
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
  inlineContainer: { justifyContent: "center", minHeight: 52 },
  inlineControl: { flex: 1 },
  inlineLabel: { width: 110 },
  inlineRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingVertical: 8,
  },
});
