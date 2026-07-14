import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";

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
   * handles its own keyboard offset.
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
  const padStyle = padded ? { padding: theme.layout.screenInsetH } : undefined;
  const widthStyle = maxContentWidth
    ? {
        maxWidth: maxContentWidth,
        width: "100%" as const,
        alignSelf: "center" as const,
      }
    : undefined;

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[
        padStyle,
        centered && styles.centeredContent,
        widthStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, padStyle, widthStyle]}>{children}</View>
  );

  const content = form ? (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      {body}
    </KeyboardAvoidingView>
  ) : (
    body
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.fill, { backgroundColor: theme.colors.background }]}
    >
      {content}
      {footer}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centeredContent: { flexGrow: 1, justifyContent: "center" },
});
