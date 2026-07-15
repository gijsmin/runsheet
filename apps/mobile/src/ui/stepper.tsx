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
  /** Small line under the control, e.g. "of 5". */
  caption?: string;
};

/**
 * Compact − n + control: one bordered pill with hairline-separated cells.
 * Cells keep a 44pt-tall target — this is used on a moving floor, one-handed,
 * and a missed tap costs an operator far more than the row costs in pixels.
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

  const step = (next: number, label: string, leading: boolean) => (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: next === value }}
      disabled={next === value}
      hitSlop={4}
      onPress={() => onChange(next)}
      style={({ pressed }) => [
        styles.cell,
        pressed && { backgroundColor: theme.colors.pressedRow },
        next === value && styles.disabled,
      ]}
    >
      <Icon
        color={theme.colors.accentText}
        name={leading ? "remove" : "add"}
        size="sm"
      />
    </Pressable>
  );

  return (
    <View style={styles.wrap}>
      <View
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.container,
          {
            borderColor: theme.colors.strongBorder,
            borderRadius: theme.radius.lg,
          },
        ]}
      >
        {step(Math.max(min, value - 1), `Decrease ${accessibilityLabel}`, true)}
        <View style={[styles.readout, { borderColor: theme.colors.border }]}>
          <AppText variant="bodyEmphasis">{String(value)}</AppText>
        </View>
        {step(
          Math.min(max, value + 1),
          `Increase ${accessibilityLabel}`,
          false,
        )}
      </View>
      {caption ? (
        <AppText color="mutedText" variant="caption">
          {caption}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  cell: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 42,
    width: 44,
  },
  container: {
    alignItems: "stretch",
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    overflow: "hidden",
  },
  disabled: { opacity: 0.35 },
  readout: {
    alignItems: "center",
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    minWidth: 40,
    paddingHorizontal: 6,
  },
  wrap: { alignItems: "center", gap: 2 },
});
