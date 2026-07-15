import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { MotionPressable } from "./motion";

type ListRowProps = {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  selected?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  /** Overrides the accessibility label when the visible text is not enough. */
  accessibilityLabel?: string;
  /** Role for option rows (radio/checkbox); defaults to button when pressable. */
  accessibilityRole?: "button" | "radio" | "checkbox";
  /** Draw a separator under the row (all but the last row of a section). */
  separator?: boolean;
  /** Denser row for option lists, where many choices must fit one sheet. */
  compact?: boolean;
};

/** Standard tappable row for lists and settings sections. */
export const ListRow = ({
  title,
  subtitle,
  left,
  right,
  onPress,
  selected = false,
  destructive = false,
  disabled = false,
  accessibilityLabel,
  accessibilityRole,
  separator = false,
  compact = false,
}: ListRowProps) => {
  const { theme } = useTheme();
  const titleColor = destructive ? theme.colors.destructive : theme.colors.text;
  const role = accessibilityRole ?? (onPress ? "button" : undefined);
  const isChoice = role === "radio" || role === "checkbox";

  return (
    <MotionPressable
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole={role}
      accessibilityState={
        isChoice ? { checked: selected, disabled } : { disabled, selected }
      }
      disabled={disabled || !onPress}
      onPress={onPress}
      pressedScale={0.99}
      style={({ pressed }) => [
        styles.row,
        compact && styles.compact,
        { minHeight: compact ? theme.touchTarget : theme.listRowMinHeight },
        selected && { backgroundColor: theme.colors.selectedRow },
        pressed && { backgroundColor: theme.colors.pressedRow },
        separator && {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
        disabled && styles.disabled,
      ]}
    >
      {left ? <View style={styles.side}>{left}</View> : null}
      <View style={styles.body}>
        <Text
          numberOfLines={1}
          style={{
            color: titleColor,
            fontSize: theme.fontSize.body,
            fontWeight: "500",
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={2}
            style={{
              color: theme.colors.secondaryText,
              fontSize: theme.fontSize.caption,
              marginTop: 2,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.side}>{right}</View> : null}
    </MotionPressable>
  );
};

const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: "center" },
  compact: { paddingVertical: 4 },
  disabled: { opacity: 0.5 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  side: { alignItems: "center", justifyContent: "center" },
});
