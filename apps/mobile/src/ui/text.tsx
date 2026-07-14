import { Text, type TextProps } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import type { ColorTokens, TypographyRole } from "@/theme/tokens";
import { typography } from "@/theme/tokens";

// Omit RN's ARIA `role` prop; ours is the typography role. Use
// accessibilityRole for semantics.
type AppTextProps = Omit<TextProps, "role"> & {
  /** Typography role — sets size, weight, and the dynamic-type cap. */
  role?: TypographyRole;
  /** Semantic color token. Defaults to primary text. */
  color?: keyof ColorTokens;
};

/**
 * The text primitive. Every role caps maxFontSizeMultiplier per its purpose so
 * OS font scaling never clips dense rows or chrome while body copy still scales
 * fully. Feature code uses this instead of raw <Text> so scaling stays honest.
 */
export const AppText = ({
  role = "body",
  color = "text",
  style,
  ...rest
}: AppTextProps) => {
  const { theme } = useTheme();
  const spec = typography[role];
  return (
    <Text
      maxFontSizeMultiplier={spec.maxFontSizeMultiplier}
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
};
