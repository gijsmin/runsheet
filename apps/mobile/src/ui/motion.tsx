import { type ComponentProps, forwardRef, type Ref } from "react";
import {
  Pressable,
  type PressableStateCallbackType,
  type View,
} from "react-native";
import {
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  ReduceMotion,
  ZoomIn,
  ZoomOut,
} from "react-native-reanimated";

/** Shared short transitions keep motion consistent and honor the OS setting. */
export const motion = {
  fadeIn: FadeIn.duration(160).reduceMotion(ReduceMotion.System),
  fadeOut: FadeOut.duration(100).reduceMotion(ReduceMotion.System),
  riseIn: FadeInUp.duration(180).reduceMotion(ReduceMotion.System),
  settleIn: FadeInDown.duration(180).reduceMotion(ReduceMotion.System),
  zoomIn: ZoomIn.duration(140).reduceMotion(ReduceMotion.System),
  zoomOut: ZoomOut.duration(100).reduceMotion(ReduceMotion.System),
} as const;

type MotionPressableProps = ComponentProps<typeof Pressable> & {
  /** Small scale feedback only; layout and color feedback stay with the caller. */
  pressedScale?: number;
};

/**
 * Pressable with subtle scale-down feedback while pressed. Deliberately a
 * plain RN Pressable: Reanimated's createAnimatedComponent(Pressable) started
 * silently dropping function styles once a GestureHandlerRootView wraps the
 * app, which erased every themed background. A static pressed transform needs
 * no animation driver and no Reduce Motion handling (nothing moves over time).
 */
const MotionPressableInner = (
  { pressedScale = 0.98, style, ...props }: MotionPressableProps,
  ref: Ref<View>,
) => {
  return (
    <Pressable
      {...props}
      ref={ref}
      style={(state: PressableStateCallbackType) => [
        typeof style === "function" ? style(state) : style,
        state.pressed && { transform: [{ scale: pressedScale }] },
      ]}
    />
  );
};

export const MotionPressable = forwardRef(MotionPressableInner);
MotionPressable.displayName = "MotionPressable";
