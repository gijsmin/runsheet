import { type ReactNode, useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  findNodeHandle,
  Pressable,
  StyleSheet,
  type Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import Animated, {
  FadeIn,
  FadeOut,
  runOnJS,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { useSheetSlot } from "./sheet-host";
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
const DRAG_DISMISS_VELOCITY = 800;

const SheetOverlay = ({
  onClose,
  title,
  children,
  headerAccessory,
  footer,
}: Omit<SheetProps, "visible">) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const headingRef = useRef<Text>(null);

  useEffect(() => {
    const handle = findNodeHandle(headingRef.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        onClose();
        return true;
      },
    );
    return () => subscription.remove();
  }, [onClose]);

  // Drag-to-dismiss on the grabber region only, so body scroll views keep
  // their own gesture. Downward drags follow the finger; release past the
  // threshold closes, otherwise the card springs back.
  const dragOffset = useSharedValue(0);
  const pan = Gesture.Pan()
    .onUpdate((event) => {
      dragOffset.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (
        event.translationY > DRAG_DISMISS_DISTANCE ||
        event.velocityY > DRAG_DISMISS_VELOCITY
      ) {
        runOnJS(onClose)();
      } else {
        dragOffset.value = withSpring(0, { damping: 20, stiffness: 250 });
      }
    });
  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragOffset.value }],
  }));

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Animated.View
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(150)}
        style={[styles.backdrop, { backgroundColor: theme.colors.backdrop }]}
      >
        <Pressable
          accessibilityLabel="Close"
          accessibilityRole="button"
          onPress={onClose}
          style={styles.fill}
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents="box-none"
        style={styles.cardArea}
      >
        <Animated.View
          entering={SlideInDown.springify().damping(22).stiffness(240)}
          exiting={SlideOutDown.duration(200)}
          style={[
            dragStyle,
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderTopLeftRadius: theme.radius.sheet,
              borderTopRightRadius: theme.radius.sheet,
              maxHeight: windowHeight * 0.85,
              paddingBottom: Math.max(insets.bottom, theme.spacing.md),
            },
          ]}
          accessibilityViewIsModal
        >
          <GestureDetector gesture={pan}>
            <View>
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
          </GestureDetector>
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
 * A same-window overlay teleported to the nearest `Screen` host: dimmed
 * backdrop, drag handle, content-fit height. Traps VoiceOver focus on the
 * heading while shown; slide/fade animations follow the system reduce-motion
 * setting via Reanimated.
 */
export const RunsheetSheet = ({ visible, ...overlay }: SheetProps) => {
  useSheetSlot(<SheetOverlay {...overlay} />, visible);
  return null;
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
