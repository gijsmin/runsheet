import { StyleSheet, Text, View } from "react-native";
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
   * Numeric accent badge in the corner while > 0 (e.g. active filters), plus
   * an active tint on the button itself. Callers must still fold the count
   * into `accessibilityLabel` — the badge is visual, not announced.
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
        <View style={[styles.badge, { backgroundColor: theme.colors.accent }]}>
          <Text
            allowFontScaling={false}
            style={[styles.badgeText, { color: theme.colors.onAccent }]}
          >
            {badge > 9 ? "9+" : badge}
          </Text>
        </View>
      ) : null}
    </MotionPressable>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    borderRadius: 999,
    height: 16,
    justifyContent: "center",
    minWidth: 16,
    paddingHorizontal: 4,
    position: "absolute",
    right: 2,
    top: 2,
  },
  badgeText: { fontSize: 11, fontWeight: "600" },
  button: { alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
});
