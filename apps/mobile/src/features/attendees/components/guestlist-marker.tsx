import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { guestlistBarColor } from "../lib/guestlist-color";

type GuestlistMarkerProps = {
  guestlistId: string | null;
  color: string | null;
  /** `row` fills a list row's height; `inline` sits beside text and in pickers. */
  size?: "row" | "inline";
};

/**
 * The guestlist's identity mark, everywhere it appears. A vertical bar — never a
 * dot, which is what approval status uses, and never a glyph, which is what
 * delivery state uses. Colour is supplemental: every caller also names the
 * guestlist in text.
 */
export const GuestlistMarker = ({
  guestlistId,
  color,
  size = "inline",
}: GuestlistMarkerProps) => {
  const { theme } = useTheme();
  const barColor = guestlistBarColor(
    guestlistId,
    color,
    theme.scheme,
    theme.colors.mutedText,
  );
  return (
    <View
      style={[
        styles.bar,
        size === "row" ? styles.row : styles.inline,
        { backgroundColor: barColor },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  bar: { borderRadius: 2, width: 4 },
  inline: { height: 16 },
  row: { height: 32 },
});
