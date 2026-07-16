import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "./icon";
import { MotionPressable } from "./motion";
import { AppText } from "./text";

type HeaderAction = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Chevron back affordance before the label (stack back links). */
  backIcon?: boolean;
  /** Glyph before the label (e.g. "pencil" beside Edit). */
  icon?: Parameters<typeof Icon>[0]["name"];
};

type ScreenHeaderProps = {
  /** Left action — back link ("Attendees") or modal "Cancel". */
  leading?: HeaderAction;
  /** Centered title (modal forms, account). Omit for large-title screens. */
  title?: string;
  /** Right text action — "Edit", "Done". */
  trailing?: HeaderAction;
};

const ActionButton = ({
  action,
  align,
}: {
  action: HeaderAction;
  align: "left" | "right";
}) => {
  const { theme } = useTheme();
  return (
    <MotionPressable
      accessibilityLabel={action.label}
      accessibilityRole="button"
      accessibilityState={{ disabled: action.disabled ?? false }}
      disabled={action.disabled ?? false}
      hitSlop={8}
      onPress={action.onPress}
      pressedScale={0.97}
      style={[
        styles.action,
        align === "right" && styles.actionRight,
        (action.disabled ?? false) && styles.disabled,
      ]}
    >
      {action.backIcon ? (
        <Icon color={theme.colors.accentText} name="chevron-back" size="md" />
      ) : null}
      {action.icon ? (
        <Icon color={theme.colors.accentText} name={action.icon} size="sm" />
      ) : null}
      <AppText color="accentText" variant="body">
        {action.label}
      </AppText>
    </MotionPressable>
  );
};

/**
 * In-content header row for headerless stack screens: text back link left,
 * optional centered title, text action right. Replaces the native header so
 * the design's typography and spacing apply exactly.
 */
export const ScreenHeader = ({
  leading,
  title,
  trailing,
}: ScreenHeaderProps) => {
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {leading ? <ActionButton action={leading} align="left" /> : null}
      </View>
      {title ? (
        <AppText accessibilityRole="header" variant="navTitle">
          {title}
        </AppText>
      ) : null}
      <View style={[styles.side, styles.sideRight]}>
        {trailing ? <ActionButton action={trailing} align="right" /> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    minHeight: 44,
  },
  actionRight: { justifyContent: "flex-end" },
  disabled: { opacity: 0.5 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
  },
  side: { flex: 1, flexDirection: "row" },
  sideRight: { justifyContent: "flex-end" },
});
