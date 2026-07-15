import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  KeyboardAvoidingView,
  KeyboardAwareScrollView,
} from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { resolveScreenLayout } from "./screen-layout";
import { SheetHost, SheetHostProvider } from "./sheet-host";

type ScreenProps = {
  children: ReactNode;
  /** Scrollable content (settings, forms). Lists manage their own scrolling. */
  scroll?: boolean;
  /** Wraps content in keyboard avoidance — use for screens with inputs. */
  form?: boolean;
  /** Horizontal + vertical padding. Defaults on; disable for edge-to-edge lists. */
  padded?: boolean;
  /**
   * Safe-area edges to respect. The default omits "top" because most screens
   * sit under a native stack header that already absorbs the top inset —
   * adding it again produced a blank band below every header. Headerless
   * screens (auth, workspace select) opt into "top" explicitly.
   */
  edges?: readonly ("top" | "bottom" | "left" | "right")[];
  /** Centers content vertically within the available height (auth screens). */
  centered?: boolean;
  /** Caps content width and centers it, so wide layouts don't stretch controls. */
  maxContentWidth?: number;
  /**
   * Pinned action area below the scroll content (sticky Save / primary action).
   * Sits outside the scroll region so it stays reachable; RunsheetActionBar
   * handles its own keyboard offset and bottom inset.
   */
  footer?: ReactNode;
};

/** The only screen container — owns safe areas, background, and keyboard handling. */
export const Screen = ({
  children,
  scroll = false,
  form = false,
  padded = true,
  edges = ["left", "right"],
  centered = false,
  maxContentWidth,
  footer,
}: ScreenProps) => {
  const { theme } = useTheme();
  const { canvas, column } = resolveScreenLayout({
    padded,
    centered,
    maxContentWidth,
    screenInset: theme.layout.screenInsetH,
  });

  const body = column ? <View style={column}>{children}</View> : children;

  let content: ReactNode;
  if (scroll && form) {
    // Keeps the focused input above the keyboard (auto-scroll), which a plain
    // KeyboardAvoidingView + ScrollView does not — recommended for forms.
    content = (
      <KeyboardAwareScrollView
        bottomOffset={theme.layout.footerSpacing}
        contentContainerStyle={canvas}
        keyboardShouldPersistTaps="handled"
        style={styles.fill}
      >
        {body}
      </KeyboardAwareScrollView>
    );
  } else if (scroll) {
    content = (
      <ScrollView
        contentContainerStyle={canvas}
        keyboardShouldPersistTaps="handled"
        style={styles.fill}
      >
        {body}
      </ScrollView>
    );
  } else {
    const inner = <View style={[styles.fill, canvas]}>{body}</View>;
    content = form ? (
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        {inner}
      </KeyboardAvoidingView>
    ) : (
      inner
    );
  }

  // The sheet host sits OUTSIDE the SafeAreaView: Yoga offsets absolutely
  // positioned children by the parent's padding, so a sheet mounted inside it
  // could never dim the status-bar region.
  return (
    <SheetHostProvider>
      <View style={styles.fill}>
        <SafeAreaView
          edges={edges}
          style={[styles.fill, { backgroundColor: theme.colors.background }]}
        >
          {content}
          {footer}
        </SafeAreaView>
        <SheetHost />
      </View>
    </SheetHostProvider>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
