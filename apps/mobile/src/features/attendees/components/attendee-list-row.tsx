import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Status } from "@/ui/status";
import { rowSubtitle, rowSyncBadge } from "../lib/attendee-presentation";
import {
  type AttendeeListRowProps,
  attendeeListRowPropsEqual,
} from "../lib/attendee-row-comparator";

const BADGE_LABELS = {
  pending: "Waiting to save",
  conflict: "Choose changes",
  failed: "Needs attention",
} as const;

/** Compact operational row: identity left, check-in state right. Memoized — one check-in re-renders one row. */
export const AttendeeListRowItem = memo(
  ({ row, onPress }: AttendeeListRowProps) => {
    const { theme } = useTheme();
    const badge = rowSyncBadge(row.syncStatus, row.deletedRemotely);

    return (
      <Pressable
        accessibilityLabel={`${row.name}${row.checkedIn ? ", checked in" : ""}`}
        accessibilityRole="button"
        onPress={() => onPress(row.localId)}
        style={({ pressed }) => [
          styles.row,
          {
            borderBottomColor: theme.colors.border,
            minHeight: theme.listRowMinHeight,
          },
          pressed && { backgroundColor: theme.colors.pressedRow },
        ]}
      >
        <View
          style={[
            styles.checkDot,
            {
              backgroundColor: row.checkedIn
                ? theme.colors.success
                : "transparent",
              borderColor: row.checkedIn
                ? theme.colors.success
                : theme.colors.strongBorder,
            },
          ]}
        />
        <View style={styles.body}>
          <Text
            numberOfLines={1}
            style={{
              color: theme.colors.text,
              fontSize: theme.fontSize.body,
              fontWeight: "500",
            }}
          >
            {row.name}
          </Text>
          <Text
            numberOfLines={1}
            style={{
              color: theme.colors.secondaryText,
              fontSize: theme.fontSize.caption,
              marginTop: 2,
            }}
          >
            {rowSubtitle(row)}
            {row.status === "PENDING"
              ? " · awaiting approval"
              : row.status === "DECLINED"
                ? " · declined"
                : ""}
          </Text>
        </View>
        {badge ? (
          <Status
            kind={badge === "failed" ? "destructive" : badge}
            label={BADGE_LABELS[badge]}
          />
        ) : null}
      </Pressable>
    );
  },
  attendeeListRowPropsEqual,
);

AttendeeListRowItem.displayName = "AttendeeListRowItem";

const styles = StyleSheet.create({
  body: { flex: 1 },
  checkDot: {
    borderRadius: 6,
    borderWidth: 1.5,
    height: 12,
    width: 12,
  },
  row: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
