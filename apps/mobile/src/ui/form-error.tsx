import type { StyleProp, TextStyle } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "./motion";

type FormErrorProps = {
  message?: string | null;
  style?: StyleProp<TextStyle>;
};

/** Shared safe form-level error with a polite, reduced-motion-aware entrance. */
export const FormError = ({ message, style }: FormErrorProps) => {
  const { theme } = useTheme();
  if (!message) return null;

  return (
    <Animated.Text
      accessibilityLiveRegion="polite"
      entering={motion.settleIn}
      exiting={motion.fadeOut}
      key={message}
      style={[{ color: theme.colors.destructive, marginBottom: 12 }, style]}
    >
      {message}
    </Animated.Text>
  );
};
