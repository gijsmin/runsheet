import { ActivityIndicator, StyleSheet, Text } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { MotionPressable, motion } from "./motion";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "destructive"
  | "ghost"
  | "ghostMuted"
  | "ghostDestructive";

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** `sm` is the compact in-row pill (Check in / Issue). */
  size?: "md" | "sm";
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
};

/** Standard action button. Loading state disables presses and announces busy. */
export const Button = ({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  accessibilityLabel,
}: ButtonProps) => {
  const { theme } = useTheme();
  const blocked = disabled || loading;

  const palette = {
    primary: {
      background: theme.colors.accent,
      pressed: theme.colors.accentPressed,
      label: theme.colors.onAccent,
      border: "transparent",
    },
    secondary: {
      background: theme.colors.surface,
      pressed: theme.colors.pressedRow,
      label: theme.colors.accentText,
      border: theme.colors.strongBorder,
    },
    destructive: {
      background: theme.colors.destructiveBackground,
      pressed: theme.colors.destructiveBackground,
      label: theme.colors.onAccent,
      border: "transparent",
    },
    ghost: {
      background: "transparent",
      pressed: theme.colors.pressedRow,
      label: theme.colors.accentText,
      border: "transparent",
    },
    ghostMuted: {
      background: "transparent",
      pressed: theme.colors.pressedRow,
      label: theme.colors.secondaryText,
      border: "transparent",
    },
    ghostDestructive: {
      background: "transparent",
      pressed: theme.colors.pressedRow,
      label: theme.colors.destructive,
      border: "transparent",
    },
  }[variant];
  const compact = size === "sm";

  return (
    <MotionPressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compact,
        {
          backgroundColor: pressed ? palette.pressed : palette.background,
          borderColor: palette.border,
          borderRadius: theme.radius.lg,
          minHeight: compact ? theme.controlHeight.sm : 50,
        },
        blocked && styles.blocked,
      ]}
    >
      {loading ? (
        <Animated.View entering={motion.fadeIn} key="loading">
          <ActivityIndicator color={palette.label} size="small" />
        </Animated.View>
      ) : (
        <Animated.View entering={motion.fadeIn} key="label">
          <Text
            style={{
              color: palette.label,
              fontSize: compact ? theme.fontSize.body : theme.fontSize.heading,
              fontWeight: "600",
            }}
          >
            {label}
          </Text>
        </Animated.View>
      )}
    </MotionPressable>
  );
};

const styles = StyleSheet.create({
  blocked: { opacity: 0.6 },
  button: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  compact: { alignSelf: "flex-start", paddingHorizontal: 14 },
});
