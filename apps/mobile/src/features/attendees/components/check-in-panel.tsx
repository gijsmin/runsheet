import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetSection } from "@/ui/runsheet-section";
import { RunsheetStatus } from "@/ui/runsheet-status";
import { formatEventDate } from "../lib/format-event-date";
import type { AttendeeDetailModel } from "../repositories/attendee-repository";
import type { EventDateRow } from "../hooks/use-attendee-detail";

type CheckInPanelProps = {
  detail: AttendeeDetailModel;
  dates: readonly EventDateRow[];
  timezone?: string;
};

/**
 * Check-in state per event date. Read-only for now — the check-in and undo
 * actions land with the durable outbox (write path), keeping every write on
 * the local-transaction + queue rails.
 */
export const CheckInPanel = ({
  detail,
  dates,
  timezone,
}: CheckInPanelProps) => {
  const { theme } = useTheme();

  const attendedDates =
    dates.length > 0
      ? dates.filter((date) => detail.eventDateIds.includes(date.id))
      : [];
  const rows =
    attendedDates.length > 0
      ? attendedDates
      : [{ id: "", startsAt: "", endsAt: "", name: null } as EventDateRow];

  return (
    <RunsheetSection title="Check-in">
      {rows.map((date) => {
        const checkIn = detail.activeCheckIns.find(
          (candidate) => candidate.eventDateId === date.id,
        );
        const label =
          date.id === ""
            ? "Event"
            : (date.name ?? formatEventDate(date.startsAt, timezone ?? "UTC"));
        return (
          <View key={date.id || "event"} style={styles.row}>
            <Text
              style={{
                color: theme.colors.text,
                fontSize: theme.fontSize.body,
                fontWeight: "500",
              }}
            >
              {label}
            </Text>
            {checkIn ? (
              <RunsheetStatus
                kind={checkIn.pending ? "pending" : "success"}
                label={
                  checkIn.pending
                    ? "Checked in · pending sync"
                    : `Checked in${checkIn.checkedInByName ? ` by ${checkIn.checkedInByName}` : ""}`
                }
              />
            ) : (
              <RunsheetStatus kind="neutral" label="Not checked in" />
            )}
          </View>
        );
      })}
    </RunsheetSection>
  );
};

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
