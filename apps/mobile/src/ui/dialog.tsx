import { useRef } from "react";
import {
  AccessibilityInfo,
  findNodeHandle,
  Modal,
  Pressable,
  StyleSheet,
  type Text,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "./button";
import { motion } from "./motion";
import { AppText } from "./text";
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
          style={[styles.backdrop, { backgroundColor: theme.colors.backdrop }]}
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
              <AppText
                accessibilityRole="header"
                ref={headingRef}
                variant="navTitle"
              >
                {title}
              </AppText>
              {message ? (
                <AppText
                  color="secondaryText"
                  style={styles.message}
                  variant="secondaryBody"
                >
                  {message}
                </AppText>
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
  message: { marginTop: 8 },
});
