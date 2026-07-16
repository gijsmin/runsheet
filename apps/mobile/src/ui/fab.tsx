import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "./icon";
import { MotionPressable } from "./motion";

type FabProps = {
  accessibilityLabel: string;
  onPress: () => void;
};

/** Floating add action — accent rounded square pinned bottom-right. */
export const Fab = ({ accessibilityLabel, onPress }: FabProps) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <MotionPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      pressedScale={0.94}
      style={({ pressed }) => [
        styles.fab,
        {
          backgroundColor: pressed
            ? theme.colors.accentPressed
            : theme.colors.accent,
          borderRadius: theme.radius.pill,
          bottom: Math.max(insets.bottom, theme.spacing.lg),
          height: theme.fabSize,
          right: theme.spacing.lg,
          width: theme.fabSize,
        },
      ]}
    >
      <Icon color={theme.colors.onAccent} name="add" size="lg" />
    </MotionPressable>
  );
};

const styles = StyleSheet.create({
  fab: {
    alignItems: "center",
    elevation: 4,
    justifyContent: "center",
    position: "absolute",
    shadowColor: "#000000",
    shadowOffset: { height: 4, width: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
  },
});
