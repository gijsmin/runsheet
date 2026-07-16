import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  findNodeHandle,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  type Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { AppText } from "./text";
import { useAccessibilitySettings } from "./use-accessibility-settings";

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Muted line under the centered title (e.g. the item's event date). */
  subtitle?: string;
  /** Sheet body. Provide your own ScrollView when content can exceed ~85% height. */
  children: ReactNode;
  /** Text action beside the title (Reset / Cancel / Done). */
  headerAccessory?: ReactNode;
  /** Pinned between the header and the scrolling body (e.g. a date switcher). */
  subheader?: ReactNode;
  /** Pinned area above the bottom safe area (e.g. the primary CTA). */
  footer?: ReactNode;
};

const DRAG_DISMISS_DISTANCE = 96;
const DRAG_DISMISS_VELOCITY = 0.8;

const SheetOverlay = ({
  onClose,
  title,
  subtitle,
  children,
  headerAccessory,
  subheader,
  footer,
  closing,
  onHidden,
}: Omit<SheetProps, "visible"> & {
  /** Parent set visible=false — play the exit, then report `onHidden`. */
  closing: boolean;
  onHidden: () => void;
}) => {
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
      progress.setValue(closing ? 0 : 1);
      if (closing) onHidden();
      return;
    }
    if (closing) {
      Animated.timing(progress, {
        duration: 180,
        easing: Easing.in(Easing.cubic),
        toValue: 0,
        useNativeDriver: true,
      }).start(({ finished }) => {
        // A reopen interrupts this timing; only a completed exit unmounts.
        if (finished) onHidden();
      });
      return;
    }
    Animated.timing(progress, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [progress, reduceMotion, closing, onHidden]);

  // Slide up from below the window on entrance, back down on exit; the drag
  // offset stacks on top so a released card exits from where the finger left
  // it. Interpolating over the window height keeps the range layout-free.
  const slideOffset = Animated.add(
    dragOffset,
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: [windowHeight, 0],
    }),
  );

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

  return (
    <View pointerEvents={closing ? "none" : "box-none"} style={styles.overlay}>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          accessibilityLabel="Close"
          accessibilityRole="button"
          onPress={onClose}
          style={[styles.fill, { backgroundColor: theme.colors.backdrop }]}
        />
      </Animated.View>
      <View pointerEvents="box-none" style={styles.cardArea}>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.background,
              borderTopLeftRadius: theme.radius.sheet,
              borderTopRightRadius: theme.radius.sheet,
              maxHeight: windowHeight * 0.85,
              paddingBottom: Math.max(insets.bottom, theme.spacing.md),
              transform: [{ translateY: slideOffset }],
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
              <View style={styles.headerSide} />
              <View style={styles.headerCenter}>
                <AppText
                  accessibilityRole="header"
                  numberOfLines={1}
                  ref={headingRef}
                  variant="navTitle"
                >
                  {title}
                </AppText>
                {subtitle ? (
                  <AppText
                    color="secondaryText"
                    numberOfLines={1}
                    variant="listSecondary"
                  >
                    {subtitle}
                  </AppText>
                ) : null}
              </View>
              <View style={[styles.headerSide, styles.headerAccessory]}>
                {headerAccessory}
              </View>
            </View>
          </View>
          {subheader ? (
            <View style={{ paddingHorizontal: theme.layout.sheetInsetH }}>
              {subheader}
            </View>
          ) : null}
          {/* The body is always a ScrollView: a plain flex-shrink View here
              measured to zero height, leaving visible children outside its
              bounds — and iOS clips hit-testing to bounds, so every control
              in such a sheet went dead. The ScrollView measures its content
              and stays within the card's maxHeight. */}
          <ScrollView
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            style={styles.body}
          >
            {children}
          </ScrollView>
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
      </View>
    </View>
  );
};

/**
 * The one bottom-sheet surface (filters, pickers, add item, resolve change).
 * A transparent native Modal hosting the design's card: dimmed backdrop, drag
 * handle, content-fit height. The card slides up from the bottom edge and
 * slides back out on dismiss (the Modal stays mounted until the exit
 * finishes). The modal window gives real touch/focus semantics everywhere
 * (inside form modals too); the E2E runner drives sheet content by
 * coordinates, since its iOS driver cannot traverse modal windows. Both
 * transitions jump-cut under Reduce Motion.
 */
export const RunsheetSheet = ({ visible, ...overlay }: SheetProps) => {
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) setMounted(true);
  }, [visible]);
  const onHidden = useCallback(() => setMounted(false), []);

  if (!mounted) return null;
  return (
    <Modal
      animationType="none"
      onRequestClose={overlay.onClose}
      transparent
      visible
    >
      <SheetOverlay {...overlay} closing={!visible} onHidden={onHidden} />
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
  body: { flexGrow: 0 },
  bodyContent: { flexGrow: 0 },
  // Capped like a native iPad form sheet — full-width on phones, centered
  // card on expanded widths so rows never stretch edge to edge.
  card: { maxWidth: 560, width: "100%" },
  cardArea: { alignItems: "center", flex: 1, justifyContent: "flex-end" },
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
    paddingBottom: 12,
    paddingTop: 2,
  },
  headerAccessory: { alignItems: "flex-end" },
  headerCenter: { alignItems: "center", flexShrink: 1, gap: 1 },
  headerSide: { flex: 1 },
  overlay: fullOverlay,
});
