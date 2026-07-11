import { Pressable, StyleSheet } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetIcon, type RunsheetIconName } from "./runsheet-icon";

type RunsheetIconButtonProps = {
  icon: RunsheetIconName;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
};

/** Icon-only action with a full-size touch target and a mandatory label. */
export const RunsheetIconButton = ({
  icon,
  accessibilityLabel,
  onPress,
  disabled = false,
  color,
}: RunsheetIconButtonProps) => {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          borderRadius: theme.radius.md,
          height: theme.touchTarget,
          width: theme.touchTarget,
        },
        pressed && { backgroundColor: theme.colors.pressedRow },
        disabled && styles.disabled,
      ]}
    >
      <RunsheetIcon color={color} name={icon} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: { alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
});
