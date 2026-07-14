import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { AppText } from "./text";

type SelectableChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** radio/checkbox for option groups; button for filters/removable chips. */
  role?: "button" | "radio" | "checkbox";
  accessibilityLabel?: string;
  /** Leading identity mark, e.g. a guestlist colour bar. Never the only signal. */
  leading?: ReactNode;
  /** Trailing adornment, e.g. a remove icon on filter summary chips. */
  trailing?: ReactNode;
};

/** The one pill-style toggle — guestlist/date/option selectors and filters. */
export const SelectableChip = ({
  label,
  selected,
  onPress,
  role = "button",
  accessibilityLabel,
  leading,
  trailing,
}: SelectableChipProps) => {
  const { theme } = useTheme();
  const isChoice = role === "radio" || role === "checkbox";
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole={role}
      accessibilityState={isChoice ? { checked: selected } : { selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected
            ? theme.colors.accentSubtle
            : theme.colors.subtleSurface,
          borderColor: selected ? theme.colors.accent : theme.colors.border,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      {leading}
      <AppText
        color={selected ? "accentText" : "secondaryText"}
        variant="status"
      >
        {label}
      </AppText>
      {trailing}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 44,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
