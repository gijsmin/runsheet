import { useRef } from "react";
import {
  AccessibilityInfo,
  findNodeHandle,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetButton } from "./runsheet-button";

type RunsheetDialogAction = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "destructive" | "ghost";
};

type RunsheetDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  actions: readonly RunsheetDialogAction[];
  onDismiss: () => void;
};

/** Confirmation dialog. Actions stack vertically — no tiny side-by-side targets. */
export const RunsheetDialog = ({
  visible,
  title,
  message,
  actions,
  onDismiss,
}: RunsheetDialogProps) => {
  const { theme } = useTheme();
  const headingRef = useRef<Text>(null);
  const focusHeading = () => {
    const handle = findNodeHandle(headingRef.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
  };
  return (
    <Modal
      animationType="fade"
      onShow={focusHeading}
      onRequestClose={onDismiss}
      transparent
      visible={visible}
    >
      <Pressable accessible={false} onPress={onDismiss} style={styles.backdrop}>
        <Pressable
          accessibilityViewIsModal
          onPress={(event) => event.stopPropagation()}
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.elevatedSurface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Text
            accessibilityRole="header"
            ref={headingRef}
            style={{
              color: theme.colors.text,
              fontSize: theme.fontSize.heading,
              fontWeight: "600",
            }}
          >
            {title}
          </Text>
          {message ? (
            <Text
              style={{
                color: theme.colors.secondaryText,
                fontSize: theme.fontSize.body,
                marginTop: 8,
              }}
            >
              {message}
            </Text>
          ) : null}
          <View style={styles.actions}>
            {actions.map((action) => (
              <RunsheetButton
                key={action.label}
                label={action.label}
                onPress={action.onPress}
                variant={action.variant ?? "secondary"}
              />
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  actions: { gap: 8, marginTop: 20 },
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    width: "100%",
  },
});
