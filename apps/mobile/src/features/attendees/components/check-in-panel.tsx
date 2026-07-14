import { StyleSheet, Text, View } from "react-native";
import { useEventPermissions } from "@/features/events/hooks/use-event-permissions";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";
import type { EventDateRow } from "../hooks/use-attendee-detail";
import { useCheckInAction } from "../hooks/use-check-in-action";
import { formatEventDate } from "../lib/format-event-date";
import type { AttendeeDetailModel } from "../repositories/attendee-repository";

type CheckInPanelProps = {
  detail: AttendeeDetailModel;
  dates: readonly EventDateRow[];
  timezone?: string;
  /** The date whose action lives in the sticky bar; its row shows status only. */
  primaryDateId?: string;
};

/**
 * Check-in state and actions per event date. Every action is an immediate
 * local transaction + durable outbox operation; pending state is visibly
 * distinct from server-confirmed state.
 */
export const CheckInPanel = ({
  detail,
  dates,
  timezone,
  primaryDateId,
}: CheckInPanelProps) => {
  const { theme } = useTheme();
  const permissions = useEventPermissions(detail.eventId);
  const { checkIn, undo } = useCheckInAction({
    localId: detail.localId,
    eventId: detail.eventId,
    attendeeName: detail.name,
  });

  const canPerform = permissions.includes("checkin.perform");
  const canUndo = permissions.includes("checkin.undo");
  const checkInAllowed = detail.status === "APPROVED";

  const attendedDates =
    dates.length > 0
      ? dates.filter((date) => detail.eventDateIds.includes(date.id))
      : [];
  const rows =
    attendedDates.length > 0
      ? attendedDates
      : [{ id: "", startsAt: "", endsAt: "", name: null } as EventDateRow];

  return (
    <Section title="Check-in">
      {!checkInAllowed ? (
        <Text
          style={[
            styles.notice,
            {
              color: theme.colors.secondaryText,
              fontSize: theme.fontSize.caption,
            },
          ]}
        >
          Only approved attendees can be checked in
          {detail.status === "PENDING"
            ? " — this attendee is waiting for approval"
            : ""}
          .
        </Text>
      ) : null}
      {rows.map((date) => {
        const activeCheckIn = detail.activeCheckIns.find(
          (candidate) => candidate.eventDateId === date.id,
        );
        const dateId = date.id === "" ? null : date.id;
        const label =
          date.id === ""
            ? "Event"
            : (date.name ?? formatEventDate(date.startsAt, timezone ?? "UTC"));
        return (
          <View key={date.id || "event"} style={styles.row}>
            <View style={styles.rowInfo}>
              <Text
                style={{
                  color: theme.colors.text,
                  fontSize: theme.fontSize.body,
                  fontWeight: "500",
                }}
              >
                {label}
              </Text>
              {activeCheckIn ? (
                <>
                  <Status
                    kind={activeCheckIn.pending ? "pending" : "success"}
                    label={
                      activeCheckIn.pending
                        ? "Checked in · waiting to save"
                        : `Checked in${activeCheckIn.checkedInByName ? ` by ${activeCheckIn.checkedInByName}` : ""}`
                    }
                  />
                  <Text
                    style={{
                      color: theme.colors.secondaryText,
                      fontSize: theme.fontSize.small,
                    }}
                  >
                    {formatEventDate(
                      activeCheckIn.checkedInAt,
                      timezone ?? "UTC",
                      { dateStyle: "medium", timeStyle: "short" },
                    )}
                  </Text>
                </>
              ) : (
                <Status kind="neutral" label="Not checked in" />
              )}
            </View>
            {date.id === primaryDateId
              ? null
              : activeCheckIn
                ? canUndo && (
                    <Button
                      label="Undo"
                      onPress={() => undo(dateId)}
                      variant="secondary"
                    />
                  )
                : canPerform && (
                    <Button
                      disabled={!checkInAllowed}
                      label="Check in"
                      onPress={() => checkIn(dateId)}
                    />
                  )}
          </View>
        );
      })}
    </Section>
  );
};

const styles = StyleSheet.create({
  notice: { paddingHorizontal: 16, paddingTop: 12 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  rowInfo: { flexShrink: 1, gap: 4 },
});
