import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { AppText } from "@/ui/text";

type AttendeeIdBadgeProps = {
  /** Human display id ("VOL-22"); null while the server hasn't granted one. */
  displayId: string | null;
};

/** Compact neutral chip carrying the attendee's display id. */
export const AttendeeIdBadge = ({ displayId }: AttendeeIdBadgeProps) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.strongBorder,
        },
      ]}
    >
      <AppText
        color={displayId ? "secondaryText" : "mutedText"}
        style={styles.text}
        variant="caption"
      >
        {displayId ?? "Saving…"}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  text: { fontVariant: ["tabular-nums"] },
});
