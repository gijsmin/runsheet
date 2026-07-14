import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "@/ui/icon";
import { Status } from "@/ui/status";
import { AppText } from "@/ui/text";
import { guestlistBarColor } from "../lib/guestlist-color";
import { rowMeta, rowSyncBadge } from "../lib/attendee-presentation";
import {
  type AttendeeListRowProps,
  attendeeListRowPropsEqual,
} from "../lib/attendee-row-comparator";

const BADGE_LABELS = {
  pending: "Waiting to save",
  conflict: "Choose changes",
  failed: "Needs attention",
} as const;

/** Compact operational row: guestlist marker, identity, check-in + sync state. Memoized — one check-in re-renders one row. */
export const AttendeeListRowItem = memo(
  ({ row, onPress }: AttendeeListRowProps) => {
    const { theme } = useTheme();
    const badge = rowSyncBadge(row.syncStatus, row.deletedRemotely);
    const barColor = guestlistBarColor(
      row.guestlistId,
      row.guestlistColor,
      theme.scheme,
      theme.colors.mutedText,
    );
    const label = `${row.name}${row.guestlistName ? `, ${row.guestlistName}` : ""}${
      row.checkedIn ? ", checked in" : ""
    }`;

    return (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={() => onPress(row.localId)}
        style={({ pressed }) => [
          styles.row,
          {
            borderBottomColor: theme.colors.border,
            minHeight: theme.listRowMinHeightCompact,
            paddingHorizontal: theme.layout.rowInsetH,
          },
          pressed && { backgroundColor: theme.colors.pressedRow },
        ]}
      >
        <View style={[styles.marker, { backgroundColor: barColor }]} />
        <View style={styles.body}>
          <AppText numberOfLines={1} variant="listPrimary">
            {row.name}
          </AppText>
          <AppText
            color="secondaryText"
            numberOfLines={1}
            style={styles.meta}
            variant="listSecondary"
          >
            {rowMeta(row)}
          </AppText>
        </View>
        <View style={styles.trailing}>
          {row.checkedIn ? (
            <Icon
              color={theme.colors.success}
              name="checkmark-circle"
              size="lg"
            />
          ) : null}
          {badge ? (
            <Status
              kind={badge === "failed" ? "destructive" : badge}
              label={BADGE_LABELS[badge]}
            />
          ) : null}
        </View>
      </Pressable>
    );
  },
  attendeeListRowPropsEqual,
);

AttendeeListRowItem.displayName = "AttendeeListRowItem";

const styles = StyleSheet.create({
  body: { flex: 1 },
  marker: { borderRadius: 2, height: 32, width: 4 },
  meta: { marginTop: 2 },
  row: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 12,
    paddingVertical: 6,
  },
  trailing: { alignItems: "flex-end", gap: 2 },
});
