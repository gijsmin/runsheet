import { type ComponentProps, forwardRef, type Ref, useCallback } from "react";
import {
  Pressable,
  type PressableStateCallbackType,
  type View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type MotionPressableProps = ComponentProps<typeof Pressable> & {
  /** Small scale feedback only; layout and color feedback stay with the caller. */
  pressedScale?: number;
};

/** Pressable with fast UI-thread feedback and system Reduce Motion support. */
const MotionPressableInner = (
  {
    onPressIn,
    onPressOut,
    pressedScale = 0.98,
    style,
    ...props
  }: MotionPressableProps,
  ref: Ref<View>,
) => {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const pressIn = useCallback<NonNullable<MotionPressableProps["onPressIn"]>>(
    (event) => {
      scale.value = withTiming(reduceMotion ? 1 : pressedScale, {
        duration: reduceMotion ? 0 : 80,
        easing: Easing.out(Easing.cubic),
      });
      onPressIn?.(event);
    },
    [onPressIn, pressedScale, reduceMotion, scale],
  );

  const pressOut = useCallback<NonNullable<MotionPressableProps["onPressOut"]>>(
    (event) => {
      scale.value = withTiming(1, {
        duration: reduceMotion ? 0 : 120,
        easing: Easing.out(Easing.cubic),
      });
      onPressOut?.(event);
    },
    [onPressOut, reduceMotion, scale],
  );

  return (
    <AnimatedPressable
      {...props}
      onPressIn={pressIn}
      onPressOut={pressOut}
      ref={ref}
      style={
        typeof style === "function"
          ? (state: PressableStateCallbackType) => [style(state), animatedStyle]
          : [style, animatedStyle]
      }
    />
  );
};

export const MotionPressable = forwardRef(MotionPressableInner);
MotionPressable.displayName = "MotionPressable";
