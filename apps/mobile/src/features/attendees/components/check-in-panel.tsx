import { StyleSheet, View } from "react-native";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import { Button } from "@/ui/button";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";
import { AppText } from "@/ui/text";
import type { CheckInPanelRow } from "../lib/attendee-presentation";
import { formatEventDate } from "../lib/format-event-date";
import type { AttendeeDetailModel } from "../repositories/attendee-repository";

type CheckInPanelProps = {
  /** Attended dates plus any date checked into anyway (`checkInPanelModel`). */
  rows: readonly CheckInPanelRow[];
  activeCheckIns: AttendeeDetailModel["activeCheckIns"];
  timezone: string;
  /**
   * `rows` — a multi-date attendee: each date carries its own aligned action.
   * `sticky` — a single date: the footer owns the action, rows show status only.
   * `blocked` — no action anywhere; `blockedReason` says why.
   */
  mode: "rows" | "sticky" | "blocked";
  blockedReason?: string;
  canPerform: boolean;
  canUndo: boolean;
  onCheckIn: (eventDateId: string | null) => void;
  onUndo: (eventDateId: string | null) => void;
  /** Opens the "check in for another date" sheet; absent when not offerable. */
  onOtherDates?: () => void;
};

/**
 * Check-in state per event date. Every action is an immediate local transaction
 * plus a durable outbox operation — the row flips the moment it is tapped, and
 * only a blocked delivery adds the offline cloud beside it.
 */
export const CheckInPanel = ({
  rows,
  activeCheckIns,
  timezone,
  mode,
  blockedReason,
  canPerform,
  canUndo,
  onCheckIn,
  onUndo,
  onOtherDates,
}: CheckInPanelProps) => {
  const connected = isConnected(useSyncStatus());

  return (
    <Section title="Check-in">
      {rows.map((date) => {
        const activeCheckIn = activeCheckIns.find(
          (candidate) => candidate.eventDateId === date.id,
        );
        const dateId = date.id === "" ? null : date.id;

        return (
          <View key={date.id || "event"} style={styles.row}>
            <View style={styles.rowInfo}>
              <AppText variant="listPrimary">{date.label}</AppText>
              {date.attends ? null : (
                <AppText color="mutedText" variant="caption">
                  Not on this date
                </AppText>
              )}
              {activeCheckIn ? (
                <>
                  <View style={styles.checkedIn}>
                    {/* The check-in is already saved; the cloud only reports
                        that it hasn't reached the server yet. */}
                    <Status
                      kind="success"
                      label={`Checked in${activeCheckIn.checkedInByName ? ` by ${activeCheckIn.checkedInByName}` : ""}`}
                    />
                    {activeCheckIn.pending && !connected ? (
                      <DeliveryStatus state="offlinePending" />
                    ) : null}
                  </View>
                  <AppText color="secondaryText" variant="caption">
                    {formatEventDate(activeCheckIn.checkedInAt, timezone, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </AppText>
                </>
              ) : (
                <Status kind="neutral" label="Not checked in" />
              )}
            </View>

            {mode === "rows" ? (
              <View style={styles.action}>
                {activeCheckIn
                  ? canUndo && (
                      <Button
                        accessibilityLabel={`Undo check-in, ${date.label}`}
                        label="Undo"
                        onPress={() => onUndo(dateId)}
                        variant="secondary"
                      />
                    )
                  : canPerform && (
                      <Button
                        accessibilityLabel={`Check in, ${date.label}`}
                        label="Check in"
                        onPress={() => onCheckIn(dateId)}
                      />
                    )}
              </View>
            ) : null}
          </View>
        );
      })}

      {blockedReason ? (
        <View style={styles.note}>
          <AppText color="secondaryText" variant="caption">
            {blockedReason}
          </AppText>
        </View>
      ) : null}

      {onOtherDates ? (
        <View style={styles.other}>
          <Button
            accessibilityLabel="Check in for another date"
            label="Check in for another date…"
            onPress={onOtherDates}
            variant="ghost"
          />
        </View>
      ) : null}
    </Section>
  );
};

const styles = StyleSheet.create({
  // A fixed action column keeps every button on the same left edge, so no button
  // can look like it belongs to the row above or below it.
  action: { alignItems: "flex-end", minWidth: 96 },
  checkedIn: { alignItems: "center", flexDirection: "row", gap: 8 },
  note: { paddingBottom: 12, paddingHorizontal: 16, paddingTop: 4 },
  other: { alignItems: "flex-start", paddingBottom: 6, paddingHorizontal: 8 },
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
