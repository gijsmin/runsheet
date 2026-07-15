import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";

/**
 * An item's colour mark: a rounded square, deliberately unlike the guestlist's
 * vertical bar and the approval dot. Purely supplemental — the item is always
 * named beside it.
 */
export const ItemMarker = ({ color }: { color: string | null }) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.marker,
        {
          backgroundColor: color ?? theme.colors.subtleSurface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  marker: {
    borderWidth: StyleSheet.hairlineWidth,
    height: 14,
    width: 14,
  },
});
