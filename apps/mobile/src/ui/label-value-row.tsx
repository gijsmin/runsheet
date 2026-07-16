import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import type { ColorTokens } from "@/theme/tokens";
import { Icon } from "./icon";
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
  /** Amber warning — this value has an unresolved changed-elsewhere conflict. */
  flagged?: boolean;
  /** Opens the resolve sheet; renders the "Changed elsewhere · Review" line. */
  onReview?: () => void;
};

/** Two-column read row: muted label on the left, value beside it. */
export const LabelValueRow = ({
  label,
  value,
  valueColor = "text",
  onPress,
  separator = false,
  flagged = false,
  onReview,
}: LabelValueRowProps) => {
  const { theme } = useTheme();
  return (
    <View
      style={
        separator && {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        }
      }
    >
      <MotionPressable
        accessibilityLabel={`${label}: ${value}${flagged ? ", changed on another device" : ""}`}
        disabled={!onPress}
        onPress={onPress}
        pressedScale={0.995}
        {...(onPress ? { accessibilityRole: "button" as const } : {})}
        style={({ pressed }) => [
          styles.row,
          pressed && { backgroundColor: theme.colors.pressedRow },
        ]}
      >
        <View style={styles.labelColumn}>
          <AppText color="mutedText" variant="body">
            {label}
          </AppText>
        </View>
        <AppText color={valueColor} style={styles.value} variant="body">
          {value}
        </AppText>
        {flagged ? (
          <Icon
            color={theme.colors.pendingApproval}
            name="warning-outline"
            size="sm"
          />
        ) : null}
      </MotionPressable>
      {flagged ? (
        <View style={styles.reviewLine}>
          <AppText color="secondaryText" variant="listSecondary">
            Changed elsewhere
          </AppText>
          {onReview ? (
            <MotionPressable
              accessibilityLabel={`Review the change to ${label}`}
              accessibilityRole="button"
              hitSlop={8}
              onPress={onReview}
            >
              <AppText color="accentText" variant="listSecondary">
                Review
              </AppText>
            </MotionPressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  labelColumn: { width: 124 },
  reviewLine: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 10,
    paddingTop: 2,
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
