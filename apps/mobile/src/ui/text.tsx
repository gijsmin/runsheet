import { forwardRef } from "react";
import { Text, type TextProps } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import type { ColorTokens, TypographyRole } from "@/theme/tokens";
import { typography } from "@/theme/tokens";

// `variant` (not `role`) is the typography role — avoids colliding with RN's
// ARIA `role` prop and the a11y lint. Use accessibilityRole for semantics.
type AppTextProps = Omit<TextProps, "role"> & {
  /** Typography role — sets size, weight, and the dynamic-type cap. */
  variant?: TypographyRole;
  /** Semantic color token. Defaults to primary text. */
  color?: keyof ColorTokens;
};

/**
 * The text primitive. Every role caps maxFontSizeMultiplier per its purpose so
 * OS font scaling never clips dense rows or chrome while body copy still scales
 * fully. Feature code uses this instead of raw <Text> so scaling stays honest.
 */
export const AppText = forwardRef<Text, AppTextProps>(
  ({ variant = "body", color = "text", style, ...rest }, ref) => {
    const { theme } = useTheme();
    const spec = typography[variant];
    return (
      <Text
        maxFontSizeMultiplier={spec.maxFontSizeMultiplier}
        ref={ref}
        style={[
          {
            color: theme.colors[color],
            fontSize: spec.fontSize,
            fontWeight: spec.fontWeight,
          },
          style,
        ]}
        {...rest}
      />
    );
  },
);

AppText.displayName = "AppText";
