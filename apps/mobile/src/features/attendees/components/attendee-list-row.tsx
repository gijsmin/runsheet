import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { plural } from "@/copy/plural";
import { DELIVERY_COPY } from "@/copy/sync-copy";
import { useTheme } from "@/theme/theme-provider";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Icon } from "@/ui/icon";
import { MotionPressable } from "@/ui/motion";
import { AppText } from "@/ui/text";
import { deliveryState, rowMeta } from "../lib/attendee-presentation";
import {
  type AttendeeListRowProps,
  attendeeListRowPropsEqual,
} from "../lib/attendee-row-comparator";
import { GuestlistMarker } from "./guestlist-marker";

/** Compact operational row: guestlist marker, identity, check-in + delivery state. Memoized — one check-in re-renders one row. */
export const AttendeeListRowItem = memo(
  ({ row, connected, onPress }: AttendeeListRowProps) => {
    const { theme } = useTheme();
    const delivery = deliveryState({
      syncStatus: row.syncStatus,
      deletedRemotely: row.deletedRemotely,
      connected,
    });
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
      row.assignedCount > 0
        ? `${row.issuedCount} of ${row.assignedCount} items issued`
        : null,
      row.remarkCount > 0
        ? `${row.remarkCount} ${plural(row.remarkCount, "remark", "remarks")}`
        : null,
      delivery === "healthy"
        ? null
        : DELIVERY_COPY[delivery].accessibilityLabel,
    ]
      .filter(Boolean)
      .join(", ");

    return (
      <MotionPressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={() => onPress(row.localId)}
        pressedScale={0.995}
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
        <GuestlistMarker
          color={row.guestlistColor}
          guestlistId={row.guestlistId}
          size="row"
        />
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
          {row.assignedCount > 0 ? (
            <AppText color="secondaryText" variant="caption">
              {`${row.issuedCount}/${row.assignedCount}`}
            </AppText>
          ) : null}
          {row.remarkCount > 0 ? (
            <Icon
              color={theme.colors.mutedText}
              name="chatbox-outline"
              size="sm"
            />
          ) : null}
          {row.checkedIn ? (
            <Icon
              color={theme.colors.success}
              name="checkmark-circle"
              size="lg"
            />
          ) : null}
          <DeliveryStatus state={delivery} />
        </View>
      </MotionPressable>
    );
  },
  attendeeListRowPropsEqual,
);

AttendeeListRowItem.displayName = "AttendeeListRowItem";

const styles = StyleSheet.create({
  body: { flex: 1 },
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
