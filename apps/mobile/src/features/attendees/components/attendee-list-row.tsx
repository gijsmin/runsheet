import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { DELIVERY_COPY } from "@/copy/sync-copy";
import { useTheme } from "@/theme/theme-provider";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Icon } from "@/ui/icon";
import { AppText } from "@/ui/text";
import { deliveryState, rowMeta } from "../lib/attendee-presentation";
import {
  type AttendeeListRowProps,
  attendeeListRowPropsEqual,
} from "../lib/attendee-row-comparator";
import { guestlistBarColor } from "../lib/guestlist-color";

/** Compact operational row: guestlist marker, identity, check-in + delivery state. Memoized — one check-in re-renders one row. */
export const AttendeeListRowItem = memo(
  ({ row, connected, onPress }: AttendeeListRowProps) => {
    const { theme } = useTheme();
    const delivery = deliveryState({
      syncStatus: row.syncStatus,
      deletedRemotely: row.deletedRemotely,
      connected,
    });
    const barColor = guestlistBarColor(
      row.guestlistId,
      row.guestlistColor,
      theme.scheme,
      theme.colors.mutedText,
    );
    // Announce the operationally-meaningful fields to VoiceOver, in order. The
    // delivery glyph is colour-only otherwise, so it speaks here too.
    const label = [
      row.name,
      row.displayId,
      row.guestlistName,
      row.status === "PENDING"
        ? "awaiting approval"
        : row.status === "DECLINED"
          ? "declined"
          : null,
      row.checkedIn ? "checked in" : null,
      delivery === "healthy"
        ? null
        : DELIVERY_COPY[delivery].accessibilityLabel,
    ]
      .filter(Boolean)
      .join(", ");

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
          <DeliveryStatus state={delivery} />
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
  trailing: { alignItems: "center", flexDirection: "row", gap: 8 },
});
