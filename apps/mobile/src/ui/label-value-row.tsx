import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import type { ColorTokens } from "@/theme/tokens";
import { MotionPressable } from "./motion";
import { AppText } from "./text";

type LabelValueRowProps = {
  label: string;
  value: string;
  /** Semantic value color — accent for tappable contact values. */
  valueColor?: keyof ColorTokens;
  onPress?: () => void;
  /** Hairline under the row (all but the last row of a group). */
  separator?: boolean;
  /** Red dot before the label — this value has an unresolved conflict. */
  flagged?: boolean;
};

/** Two-column read row: muted label on the left, value beside it. */
export const LabelValueRow = ({
  label,
  value,
  valueColor = "text",
  onPress,
  separator = false,
  flagged = false,
}: LabelValueRowProps) => {
  const { theme } = useTheme();
  return (
    <MotionPressable
      accessibilityLabel={`${label}: ${value}${flagged ? ", changed on another device" : ""}`}
      disabled={!onPress}
      onPress={onPress}
      pressedScale={0.995}
      {...(onPress ? { accessibilityRole: "button" as const } : {})}
      style={({ pressed }) => [
        styles.row,
        separator && {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
        pressed && { backgroundColor: theme.colors.pressedRow },
      ]}
    >
      <View style={[styles.labelColumn, flagged && styles.labelFlagged]}>
        {flagged ? (
          <View
            style={[styles.flagDot, { backgroundColor: theme.colors.conflict }]}
          />
        ) : null}
        <AppText color="mutedText" variant="body">
          {label}
        </AppText>
      </View>
      <AppText color={valueColor} style={styles.value} variant="body">
        {value}
      </AppText>
    </MotionPressable>
  );
};

const styles = StyleSheet.create({
  flagDot: { borderRadius: 3, height: 6, width: 6 },
  labelColumn: { width: 104 },
  labelFlagged: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
  },
  value: { flex: 1 },
});
