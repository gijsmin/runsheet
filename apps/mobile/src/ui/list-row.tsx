import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import type { ColorTokens } from "@/theme/tokens";
import { MotionPressable } from "./motion";
import { AppText } from "./text";

type ListRowProps = {
  title: string;
  /** Plain text, or inline spans for mixed-color lines ("Sat 12 Jul · Today"). */
  subtitle?: ReactNode;
  /** Semantic color for the subtitle (status lines: Issued, Checked in…). */
  subtitleColor?: keyof ColorTokens;
  /** Regular-weight title for settings/label rows; default is emphasized. */
  plainTitle?: boolean;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  selected?: boolean;
  destructive?: boolean;
  /** Accent-colored title for full-width action rows ("+ Add item"). */
  accent?: boolean;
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

/**
 * Standard tappable row for lists and settings sections. `selected` renders
 * the design's treatment — accent edge bar plus tint — so every selected row
 * (check-in dates, pickers, filters) looks the same.
 */
export const ListRow = ({
  title,
  subtitle,
  subtitleColor = "secondaryText",
  plainTitle = false,
  left,
  right,
  onPress,
  selected = false,
  destructive = false,
  accent = false,
  disabled = false,
  accessibilityLabel,
  accessibilityRole,
  separator = false,
  compact = false,
}: ListRowProps) => {
  const { theme } = useTheme();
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
        disabled && styles.disabled,
      ]}
    >
      {separator ? (
        <View
          style={[styles.separator, { backgroundColor: theme.colors.border }]}
        />
      ) : null}
      {selected ? (
        <View
          style={[styles.selectedBar, { backgroundColor: theme.colors.accent }]}
        />
      ) : null}
      {left ? <View style={styles.side}>{left}</View> : null}
      <View style={styles.body}>
        <AppText
          color={destructive ? "destructive" : accent ? "accentText" : "text"}
          numberOfLines={1}
          variant={plainTitle ? "body" : "listPrimary"}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText
            color={subtitleColor}
            numberOfLines={2}
            style={styles.subtitle}
            variant="listSecondary"
          >
            {subtitle}
          </AppText>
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
  // Bleeds through the parent card/sheet inset (16pt everywhere) so the
  // selected/pressed tint and the accent edge bar reach the surface's edges;
  // the padding puts the content back on the shared grid.
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    marginHorizontal: -16,
    paddingHorizontal: 32,
    paddingVertical: 10,
  },
  selectedBar: {
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
    width: 4,
  },
  // iOS-style inset hairline: starts at the content edge, runs to the
  // surface's trailing edge.
  separator: {
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    left: 32,
    position: "absolute",
    right: 0,
  },
  side: { alignItems: "center", justifyContent: "center" },
  subtitle: { marginTop: 2 },
});
