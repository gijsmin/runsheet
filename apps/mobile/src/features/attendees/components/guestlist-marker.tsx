import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { guestlistBarColor } from "../lib/guestlist-color";

type GuestlistMarkerProps = {
  guestlistId: string | null;
  color: string | null;
  /**
   * `edge` stretches the full row height flush to the screen edge (list rows);
   * `row` fills a list row's height; `inline` sits beside text and in pickers.
   */
  size?: "row" | "inline" | "edge";
};

/**
 * The guestlist's identity mark, everywhere it appears: an edge bar on list
 * rows, a dot beside text (detail header, pickers, filters) — approval status
 * is text, and delivery state is a glyph, so the dot stays unambiguous.
 * Colour is supplemental: every caller also names the guestlist in text.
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
        size === "edge" ? styles.edge : styles.bar,
        size === "row" && styles.row,
        size === "inline" && styles.inline,
        { backgroundColor: barColor },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  bar: { borderRadius: 2, width: 4 },
  edge: { alignSelf: "stretch", width: 4 },
  inline: { borderRadius: 5, height: 10, width: 10 },
  row: { height: 32 },
});
