import { Switch } from "react-native";
import { useTheme } from "@/theme/theme-provider";

type AppSwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
};

/** Themed toggle. Platform switch behind the wrapper, accent track when on. */
export const AppSwitch = ({
  value,
  onValueChange,
  accessibilityLabel,
  disabled = false,
}: AppSwitchProps) => {
  const { theme } = useTheme();
  return (
    <Switch
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onValueChange={onValueChange}
      thumbColor={theme.colors.surface}
      trackColor={{
        false: theme.colors.strongBorder,
        true: theme.colors.accent,
      }}
      value={value}
    />
  );
};
