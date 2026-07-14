import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Icon, type IconName } from "./icon";

type IconButtonProps = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  /**
   * Accent count in the corner (e.g. active filters). Zero hides it, and the
   * button itself takes an active tint — the count alone is easy to miss.
   * Callers must fold the count into `accessibilityLabel`.
   */
  badge?: number;
};

/** Icon-only action with a full-size touch target and a mandatory label. */
export const IconButton = ({
  icon,
  accessibilityLabel,
  onPress,
  disabled = false,
  color,
  badge = 0,
}: IconButtonProps) => {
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
        badge > 0 && { backgroundColor: theme.colors.accentSubtle },
        pressed && { backgroundColor: theme.colors.pressedRow },
        disabled && styles.disabled,
      ]}
    >
      <Icon
        color={color ?? (badge > 0 ? theme.colors.accentText : undefined)}
        name={icon}
      />
      {badge > 0 ? (
        <View style={[styles.badge, { backgroundColor: theme.colors.accent }]}>
          <Text style={[styles.badgeText, { color: theme.colors.onAccent }]}>
            {badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    borderRadius: 8,
    justifyContent: "center",
    minWidth: 16,
    paddingHorizontal: 4,
    position: "absolute",
    right: 2,
    top: 2,
  },
  badgeText: { fontSize: 10, fontWeight: "700" },
  button: { alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
});
