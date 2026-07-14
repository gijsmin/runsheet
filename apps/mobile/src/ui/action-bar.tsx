import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { AppText } from "./text";

type ActionBarProps = {
  /** Primary (and optional secondary) action buttons. */
  children: ReactNode;
  /** Inline reason / status line above the actions (queued, offline, blocked). */
  note?: string;
};

/**
 * Sticky bottom action surface. Rides the keyboard via KeyboardStickyView and
 * respects the bottom safe area, so the primary action stays reachable without
 * scrolling. Passed to `Screen`'s `footer` slot — normal flex flow, no absolute
 * positioning. Opaque by default; translucent chrome is layered in behind the
 * glass-chrome flag.
 */
export const ActionBar = ({ children, note }: ActionBarProps) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <KeyboardStickyView>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            paddingBottom: theme.layout.footerSpacing + insets.bottom,
            paddingHorizontal: theme.layout.screenInsetH,
            paddingTop: theme.layout.footerSpacing,
          },
        ]}
      >
        {note ? (
          <AppText
            accessibilityLiveRegion="polite"
            color="secondaryText"
            variant="caption"
            style={styles.note}
          >
            {note}
          </AppText>
        ) : null}
        <View style={styles.actions}>{children}</View>
      </View>
    </KeyboardStickyView>
  );
};

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth },
  note: { marginBottom: 8 },
  actions: { gap: 8 },
});
