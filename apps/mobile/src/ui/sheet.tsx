import { type ReactNode, useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  findNodeHandle,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  type Text,
  useWindowDimensions,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { useAccessibilitySettings } from "./use-accessibility-settings";
import { AppText } from "./text";

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Sheet body. Provide your own ScrollView when content can exceed ~85% height. */
  children: ReactNode;
  /** Text action beside the title (Reset / Cancel / Done). */
  headerAccessory?: ReactNode;
  /** Pinned area above the bottom safe area (e.g. the primary CTA). */
  footer?: ReactNode;
};

const DRAG_DISMISS_DISTANCE = 96;
const DRAG_DISMISS_VELOCITY = 0.8;

const SheetOverlay = ({
  onClose,
  title,
  children,
  headerAccessory,
  footer,
}: Omit<SheetProps, "visible">) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useAccessibilitySettings();
  const { height: windowHeight } = useWindowDimensions();
  const headingRef = useRef<Text>(null);

  // Core Animated, not Reanimated: this dev client's Reanimated views render
  // but never hit-test inside absolute overlays, which made every sheet
  // touch-dead (and its AnimatedPressable dropped function styles outright).
  const progress = useRef(new Animated.Value(0)).current;
  const dragOffset = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [progress, reduceMotion]);

  useEffect(() => {
    const handle = findNodeHandle(headingRef.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
  }, []);

  // Drag-to-dismiss on the grabber region only, so body scroll views keep
  // their own gesture. Downward drags follow the finger; release past the
  // threshold closes, otherwise the card springs back.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) =>
        gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_event, gesture) => {
        dragOffset.setValue(Math.max(0, gesture.dy));
      },
      onPanResponderRelease: (_event, gesture) => {
        if (
          gesture.dy > DRAG_DISMISS_DISTANCE ||
          gesture.vy > DRAG_DISMISS_VELOCITY
        ) {
          onCloseRef.current();
        } else {
          Animated.spring(dragOffset, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  const slideIn = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [Math.min(windowHeight * 0.5, 420), 0],
  });

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          accessibilityLabel="Close"
          accessibilityRole="button"
          onPress={onClose}
          style={[styles.fill, { backgroundColor: theme.colors.backdrop }]}
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents="box-none"
        style={styles.cardArea}
      >
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderTopLeftRadius: theme.radius.sheet,
              borderTopRightRadius: theme.radius.sheet,
              maxHeight: windowHeight * 0.85,
              paddingBottom: Math.max(insets.bottom, theme.spacing.md),
              transform: [{ translateY: Animated.add(slideIn, dragOffset) }],
            },
          ]}
        >
          <View {...pan.panHandlers}>
            <Pressable
              accessibilityLabel="Close"
              accessibilityRole="button"
              onPress={onClose}
              style={styles.handleArea}
            >
              <View
                style={[
                  styles.handle,
                  { backgroundColor: theme.colors.strongBorder },
                ]}
              />
            </Pressable>
            <View
              style={[
                styles.header,
                { paddingHorizontal: theme.layout.sheetInsetH },
              ]}
            >
              <AppText
                accessibilityRole="header"
                ref={headingRef}
                variant="screenTitle"
              >
                {title}
              </AppText>
              {headerAccessory}
            </View>
          </View>
          <View style={styles.body}>{children}</View>
          {footer ? (
            <View
              style={[
                styles.footer,
                { paddingHorizontal: theme.layout.sheetInsetH },
              ]}
            >
              {footer}
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
};

/**
 * The one bottom-sheet surface (filters, pickers, add item, resolve change).
 * A transparent native Modal hosting the design's card: dimmed backdrop, drag
 * handle, content-fit height. The modal window gives real touch/focus
 * semantics everywhere (inside form modals too); the E2E runner drives sheet
 * content by coordinates, since its iOS driver cannot traverse modal windows.
 * The entrance jump-cuts under Reduce Motion.
 */
export const RunsheetSheet = ({ visible, ...overlay }: SheetProps) => {
  if (!visible) return null;
  return (
    <Modal
      animationType="none"
      onRequestClose={overlay.onClose}
      transparent
      visible
    >
      <SheetOverlay {...overlay} />
    </Modal>
  );
};

const fullOverlay = {
  bottom: 0,
  left: 0,
  position: "absolute",
  right: 0,
  top: 0,
} as const;

const styles = StyleSheet.create({
  backdrop: fullOverlay,
  body: { flexShrink: 1 },
  card: { width: "100%" },
  cardArea: { flex: 1, justifyContent: "flex-end" },
  fill: { flex: 1 },
  footer: { paddingTop: 12 },
  handle: { borderRadius: 3, height: 5, width: 36 },
  handleArea: {
    alignItems: "center",
    minHeight: 24,
    justifyContent: "center",
    paddingVertical: 8,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 12,
    paddingTop: 2,
  },
  overlay: fullOverlay,
});
