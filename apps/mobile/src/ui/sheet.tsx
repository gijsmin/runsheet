import { type ReactNode, useRef } from "react";
import {
  AccessibilityInfo,
  findNodeHandle,
  Modal,
  Pressable,
  StyleSheet,
  type Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { useAccessibilitySettings } from "@/ui/use-accessibility-settings";
import { Icon } from "./icon";
import { AppText } from "./text";

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Scrollable body content. */
  children: ReactNode;
  /** Optional control beside the title (e.g. a refresh button). */
  headerAccessory?: ReactNode;
  /** Pinned area above the bottom safe area (e.g. Done / Clear all). */
  footer?: ReactNode;
};

/**
 * Page-sheet modal — the one bottom-sheet surface (event switcher, filters,
 * pickers). Opaque content per the material strategy; the native pageSheet
 * chrome supplies the system depth. Moves VoiceOver focus to the heading on
 * open and traps focus while shown.
 */
export const RunsheetSheet = ({
  visible,
  onClose,
  title,
  children,
  headerAccessory,
  footer,
}: SheetProps) => {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySettings();
  const headingRef = useRef<Text>(null);

  const focusHeading = () => {
    const handle = findNodeHandle(headingRef.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
  };

  return (
    <Modal
      animationType={reduceMotion ? "none" : "slide"}
      onRequestClose={onClose}
      onShow={focusHeading}
      presentationStyle="pageSheet"
      visible={visible}
    >
      <SafeAreaView
        edges={["top", "bottom", "left", "right"]}
        style={[styles.sheet, { backgroundColor: theme.colors.background }]}
      >
        <View
          accessibilityViewIsModal
          style={[
            styles.header,
            { paddingHorizontal: theme.layout.screenInsetH },
          ]}
        >
          <AppText
            accessibilityRole="header"
            ref={headingRef}
            variant="navTitle"
          >
            {title}
          </AppText>
          <View style={styles.headerRight}>
            {headerAccessory}
            <Pressable
              accessibilityLabel="Close"
              accessibilityRole="button"
              hitSlop={8}
              onPress={onClose}
            >
              <Icon name="close" />
            </Pressable>
          </View>
        </View>
        <View style={styles.body}>{children}</View>
        {footer ? (
          <View
            style={[
              styles.footer,
              {
                borderTopColor: theme.colors.border,
                paddingHorizontal: theme.layout.screenInsetH,
                paddingTop: theme.layout.footerSpacing,
              },
            ]}
          >
            {footer}
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 16,
  },
  headerRight: { alignItems: "center", flexDirection: "row", gap: 16 },
  body: { flex: 1 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingBottom: 4 },
});
