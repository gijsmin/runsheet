import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/theme/theme-provider";

/** Single icon family for the whole app — no ad-hoc icon imports in features. */
export type RunsheetIconName = keyof typeof Ionicons.glyphMap;

type RunsheetIconProps = {
  name: RunsheetIconName;
  size?: "sm" | "md" | "lg";
  color?: string | undefined;
};

export const RunsheetIcon = ({
  name,
  size = "md",
  color,
}: RunsheetIconProps) => {
  const { theme } = useTheme();
  return (
    <Ionicons
      color={color ?? theme.colors.secondaryText}
      name={name}
      size={theme.iconSize[size]}
    />
  );
};
