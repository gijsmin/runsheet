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
  /** Draw a separator under the row (all but the last row of a section). */
  separator?: boolean;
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
  separator = false,
}: ListRowProps) => {
  const { theme } = useTheme();
  const titleColor = destructive ? theme.colors.destructive : theme.colors.text;

  return (
    <MotionPressable
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityState={{ disabled, selected }}
      disabled={disabled || !onPress}
      onPress={onPress}
      pressedScale={0.99}
      style={({ pressed }) => [
        styles.row,
        { minHeight: theme.listRowMinHeight },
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
            numberOfLines={1}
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
