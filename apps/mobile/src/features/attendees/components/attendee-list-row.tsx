import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { DELIVERY_COPY } from "@/copy/sync-copy";
import { formatEventDate } from "@/features/attendees/lib/format-event-date";
import { useTheme } from "@/theme/theme-provider";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Icon } from "@/ui/icon";
import { MotionPressable } from "@/ui/motion";
import { AppText } from "@/ui/text";
import {
  deliveryState,
  rowMeta,
  rowRightModel,
} from "../lib/attendee-presentation";
import {
  type AttendeeListRowProps,
  attendeeListRowPropsEqual,
} from "../lib/attendee-row-comparator";
import { GuestlistMarker } from "./guestlist-marker";

const formatCheckInTime = (iso: string, timezone: string): string =>
  formatEventDate(iso, timezone, {
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
  });

/** Compact operational row: edge guestlist bar, identity, per-date check-in. Memoized — one check-in re-renders one row. */
export const AttendeeListRowItem = memo(
  ({ row, connected, timezone, onPress }: AttendeeListRowProps) => {
    const { theme } = useTheme();
    const delivery = deliveryState({
      syncStatus: row.syncStatus,
      deletedRemotely: row.deletedRemotely,
      connected,
    });
    const meta = rowMeta(row);
    const right = rowRightModel(row, (iso) => formatCheckInTime(iso, timezone));
    const metaColor =
      meta.tone === "pendingApproval"
        ? theme.colors.pendingApproval
        : meta.tone === "declined"
          ? theme.colors.destructive
          : theme.colors.secondaryText;

    // Announce the operationally-meaningful fields to VoiceOver, in order. The
    // delivery glyph is colour-only otherwise, so it speaks here too.
    const label = [
      row.name,
      row.displayId,
      row.guestlistName,
      row.status === "PENDING"
        ? "pending approval"
        : row.status === "DECLINED"
          ? "declined"
          : null,
      right.kind === "checkedIn" ? `checked in at ${right.time}` : null,
      right.kind === "toGo" ? "to go" : null,
      right.kind === "checkedIn" && right.pendingSync
        ? "waiting to save"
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
            minHeight: theme.listRowMinHeight,
          },
          pressed && { backgroundColor: theme.colors.pressedRow },
        ]}
      >
        <GuestlistMarker
          color={row.guestlistColor}
          guestlistId={row.guestlistId}
          size="edge"
        />
        <View style={styles.body}>
          <AppText numberOfLines={1} variant="listPrimary">
            {row.name}
          </AppText>
          <AppText
            numberOfLines={1}
            style={[styles.meta, { color: metaColor }]}
            variant="listSecondary"
          >
            {meta.text}
          </AppText>
        </View>
        <View style={styles.trailing}>
          {right.kind === "checkedIn" ? (
            <>
              <Icon color={theme.colors.success} name="checkmark" size="sm" />
              <AppText
                style={[styles.time, { color: theme.colors.success }]}
                variant="listPrimary"
              >
                {right.time}
              </AppText>
              {right.pendingSync ? (
                <Icon
                  color={theme.colors.pendingSync}
                  name="cloud-outline"
                  size="sm"
                />
              ) : null}
            </>
          ) : right.kind === "toGo" ? (
            <AppText color="secondaryText" variant="body">
              To go
            </AppText>
          ) : right.kind === "declined" ? (
            <Icon
              color={theme.colors.destructive}
              name="warning-outline"
              size="sm"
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
    paddingRight: 16,
    paddingVertical: 8,
  },
  time: { fontVariant: ["tabular-nums"] },
  trailing: { alignItems: "center", flexDirection: "row", gap: 6 },
});
