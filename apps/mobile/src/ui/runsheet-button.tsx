import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { useTheme } from "@/theme/theme-provider";

type RunsheetButtonVariant = "primary" | "secondary" | "destructive" | "ghost";

type RunsheetButtonProps = {
  label: string;
  onPress: () => void;
  variant?: RunsheetButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
};

/** Standard action button. Loading state disables presses and announces busy. */
export const RunsheetButton = ({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  accessibilityLabel,
}: RunsheetButtonProps) => {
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
      label: theme.colors.text,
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
  }[variant];

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? palette.pressed : palette.background,
          borderColor: palette.border,
          borderRadius: theme.radius.md,
          minHeight: theme.controlHeight.md,
        },
        blocked && styles.blocked,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.label} size="small" />
      ) : (
        <Text
          style={{
            color: palette.label,
            fontSize: theme.fontSize.body,
            fontWeight: "600",
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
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
});
