import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { AppText } from "./text";
import { useTabBarHeight } from "./use-tab-bar-height";

type ActionBarProps = {
  /** Primary (and optional secondary) action buttons. */
  children: ReactNode;
  /** Inline reason / status line above the actions (offline, blocked). */
  note?: string;
  /** Keeps the actions aligned with the form above them on wide screens. */
  maxContentWidth?: number;
};

/**
 * Sticky bottom action surface. Rides the keyboard via KeyboardStickyView and
 * respects the bottom safe area, so the primary action stays reachable without
 * scrolling. Passed to `Screen`'s `footer` slot — normal flex flow, no absolute
 * positioning. Opaque by default; translucent chrome is layered in behind the
 * glass-chrome flag.
 */
export const ActionBar = ({
  children,
  note,
  maxContentWidth,
}: ActionBarProps) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();

  // Inside the tab navigator the tab bar has already absorbed the home-indicator
  // inset, and the scene ends above it. `useSafeAreaInsets` still reports the
  // raw window inset, so adding it here a second time leaves a dead band of
  // empty surface under the buttons.
  const bottomInset = tabBarHeight === null ? insets.bottom : 0;

  return (
    <KeyboardStickyView>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            paddingBottom: theme.layout.footerSpacing + bottomInset,
            paddingHorizontal: theme.layout.screenInsetH,
            paddingTop: theme.layout.footerSpacing,
          },
        ]}
      >
        <View
          style={
            maxContentWidth
              ? {
                  alignSelf: "center",
                  maxWidth: maxContentWidth,
                  width: "100%",
                }
              : undefined
          }
        >
          {note ? (
            <AppText
              accessibilityLiveRegion="polite"
              color="secondaryText"
              style={styles.note}
              variant="caption"
            >
              {note}
            </AppText>
          ) : null}
          <View style={styles.actions}>{children}</View>
        </View>
      </View>
    </KeyboardStickyView>
  );
};

const styles = StyleSheet.create({
  actions: { gap: 8 },
  bar: { borderTopWidth: StyleSheet.hairlineWidth },
  note: { marginBottom: 8 },
});
