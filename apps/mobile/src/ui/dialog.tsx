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
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "./button";
import { motion } from "./motion";
import { useAccessibilitySettings } from "./use-accessibility-settings";

type DialogAction = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "destructive" | "ghost";
};

type DialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  actions: readonly DialogAction[];
  onDismiss: () => void;
};

/** Confirmation dialog. Actions stack vertically — no tiny side-by-side targets. */
export const Dialog = ({
  visible,
  title,
  message,
  actions,
  onDismiss,
}: DialogProps) => {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySettings();
  const headingRef = useRef<Text>(null);
  const focusHeading = () => {
    const handle = findNodeHandle(headingRef.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
  };
  return (
    <Modal
      animationType={reduceMotion ? "none" : "fade"}
      onShow={focusHeading}
      onRequestClose={onDismiss}
      transparent
      visible={visible}
    >
      {visible ? (
        <Pressable
          accessible={false}
          onPress={onDismiss}
          style={styles.backdrop}
        >
          <Animated.View entering={motion.settleIn} style={styles.cardShell}>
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
                  <Button
                    key={action.label}
                    label={action.label}
                    onPress={action.onPress}
                    variant={action.variant ?? "secondary"}
                  />
                ))}
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      ) : null}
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
  },
  // Alert-sized on every screen — a confirmation must never span an iPad.
  cardShell: { maxWidth: 420, width: "100%" },
});
