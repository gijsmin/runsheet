import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { MotionPressable } from "./motion";

type SegmentOption<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
};

/**
 * Segmented single-choice control. RN implementation behind the wrapper —
 * @expo/ui's Picker needs a native Host subtree whose intrinsic sizing inside
 * settings rows was not worth the trade; the wrapper keeps that swappable.
 */
export const SegmentedControl = <T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) => {
  const { theme } = useTheme();
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="radiogroup"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.subtleSurface,
          borderRadius: theme.radius.lg,
        },
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <MotionPressable
            accessibilityLabel={option.label}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => onChange(option.value)}
            pressedScale={0.96}
            style={[
              styles.segment,
              {
                borderRadius: theme.radius.md,
                minHeight: theme.controlHeight.sm,
              },
              selected && [
                styles.selectedSegment,
                { backgroundColor: theme.colors.surface },
              ],
            ]}
          >
            <Text
              style={{
                color: selected
                  ? theme.colors.text
                  : theme.colors.secondaryText,
                fontSize: theme.fontSize.body,
                fontWeight: selected ? "600" : "400",
              }}
            >
              {option.label}
            </Text>
          </MotionPressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 2,
    padding: 3,
  },
  segment: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    paddingVertical: 6,
  },
  selectedSegment: {
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
});
