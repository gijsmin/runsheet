import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { Icon, type IconName } from "./icon";
import { MotionPressable, motion } from "./motion";

type IconButtonProps = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  /** Subtle grey chip behind the icon (the overview's filter button). */
  surface?: boolean;
  /**
   * Accent dot in the corner while > 0 (e.g. active filters), plus an active
   * tint on the button itself. Callers must fold the actual count into
   * `accessibilityLabel` — the dot only says "something is active".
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
  surface = false,
  badge = 0,
}: IconButtonProps) => {
  const { theme } = useTheme();
  return (
    <MotionPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      pressedScale={0.92}
      style={({ pressed }) => [
        styles.button,
        {
          borderRadius: theme.radius.lg,
          height: theme.touchTarget,
          width: theme.touchTarget,
        },
        surface && { backgroundColor: theme.colors.subtleSurface },
        badge > 0 && { backgroundColor: theme.colors.accentSubtle },
        pressed && { backgroundColor: theme.colors.pressedRow },
        disabled && styles.disabled,
      ]}
    >
      <Animated.View entering={motion.zoomIn} key={icon}>
        <Icon
          color={color ?? (badge > 0 ? theme.colors.accentText : undefined)}
          name={icon}
        />
      </Animated.View>
      {badge > 0 ? (
        <View
          style={[styles.badge, { backgroundColor: theme.colors.accent }]}
        />
      ) : null}
    </MotionPressable>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 4,
    height: 8,
    position: "absolute",
    right: 6,
    top: 6,
    width: 8,
  },
  button: { alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
});
