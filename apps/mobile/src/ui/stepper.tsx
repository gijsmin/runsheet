import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "./icon";
import { AppText } from "./text";

type StepperProps = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Names the thing being counted, e.g. "Issued drink tokens". */
  accessibilityLabel: string;
  /** Small line under the value, e.g. "of 5". */
  caption?: string;
};

/**
 * Compact − n + control. Both buttons keep a 44pt target even though the glyph
 * is small: this is used on a moving floor, one-handed, and a missed tap costs
 * an operator far more than the row costs in pixels.
 */
export const Stepper = ({
  value,
  min,
  max,
  onChange,
  accessibilityLabel,
  caption,
}: StepperProps) => {
  const { theme } = useTheme();

  const step = (next: number, label: string) => (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: next === value }}
      disabled={next === value}
      hitSlop={4}
      onPress={() => onChange(next)}
      style={({ pressed }) => [
        styles.button,
        {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          height: theme.touchTarget,
          width: theme.touchTarget,
        },
        pressed && { backgroundColor: theme.colors.pressedRow },
        next === value && styles.disabled,
      ]}
    >
      <Icon name={next < value ? "remove" : "add"} size="sm" />
    </Pressable>
  );

  return (
    <View accessibilityLabel={accessibilityLabel} style={styles.container}>
      {step(Math.max(min, value - 1), `Decrease ${accessibilityLabel}`)}
      <View style={styles.readout}>
        <AppText variant="bodyEmphasis">{String(value)}</AppText>
        {caption ? (
          <AppText color="mutedText" variant="caption">
            {caption}
          </AppText>
        ) : null}
      </View>
      {step(Math.min(max, value + 1), `Increase ${accessibilityLabel}`)}
    </View>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
  },
  container: { alignItems: "center", flexDirection: "row", gap: 4 },
  disabled: { opacity: 0.35 },
  readout: { alignItems: "center", minWidth: 36 },
});
