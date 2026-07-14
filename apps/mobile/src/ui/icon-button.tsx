import { StyleSheet } from "react-native";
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
};

/** Icon-only action with a full-size touch target and a mandatory label. */
export const IconButton = ({
  icon,
  accessibilityLabel,
  onPress,
  disabled = false,
  color,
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
          borderRadius: theme.radius.md,
          height: theme.touchTarget,
          width: theme.touchTarget,
        },
        pressed && { backgroundColor: theme.colors.pressedRow },
        disabled && styles.disabled,
      ]}
    >
      <Animated.View entering={motion.zoomIn} key={icon}>
        <Icon color={color} name={icon} />
      </Animated.View>
    </MotionPressable>
  );
};

const styles = StyleSheet.create({
  button: { alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
});
