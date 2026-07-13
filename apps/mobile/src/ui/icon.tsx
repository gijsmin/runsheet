import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/theme/theme-provider";

/** Single icon family for the whole app — no ad-hoc icon imports in features. */
export type IconName = keyof typeof Ionicons.glyphMap;

type IconProps = {
  name: IconName;
  size?: "sm" | "md" | "lg";
  color?: string | undefined;
};

export const Icon = ({ name, size = "md", color }: IconProps) => {
  const { theme } = useTheme();
  return (
    <Ionicons
      color={color ?? theme.colors.secondaryText}
      name={name}
      size={theme.iconSize[size]}
    />
  );
};
