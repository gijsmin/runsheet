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

type RunsheetScreenProps = {
  children: ReactNode;
  /** Scrollable content (settings, forms). Lists manage their own scrolling. */
  scroll?: boolean;
  /** Wraps content in platform keyboard avoidance — use for screens with inputs. */
  form?: boolean;
  /** Horizontal + vertical padding. Defaults on; disable for edge-to-edge lists. */
  padded?: boolean;
  /** Safe-area edges to respect. Tab screens usually omit "bottom". */
  edges?: readonly ("top" | "bottom" | "left" | "right")[];
};

/** The only screen container — owns safe areas, background, and keyboard handling. */
export const RunsheetScreen = ({
  children,
  scroll = false,
  form = false,
  padded = true,
  edges = ["top", "left", "right"],
}: RunsheetScreenProps) => {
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
