import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";

type ScreenProps = {
  children: ReactNode;
  /** Scrollable content (settings, forms). Lists manage their own scrolling. */
  scroll?: boolean;
  /** Wraps content in platform keyboard avoidance — use for screens with inputs. */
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
};

/** The only screen container — owns safe areas, background, and keyboard handling. */
export const Screen = ({
  children,
  scroll = false,
  form = false,
  padded = true,
  edges = ["left", "right"],
}: ScreenProps) => {
  const { theme } = useTheme();

  const inner = scroll ? (
    <ScrollView
      contentContainerStyle={padded ? styles.padded : undefined}
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, padded && styles.padded]}>{children}</View>
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.fill, { backgroundColor: theme.colors.background }]}
    >
      {form ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.fill}
        >
          {inner}
        </KeyboardAvoidingView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  padded: { padding: 16 },
});
