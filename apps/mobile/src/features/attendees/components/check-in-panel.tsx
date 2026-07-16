import { StyleSheet, View } from "react-native";
import { SAVED_ON_DEVICE_LABEL } from "@/copy/sync-copy";
import { isEventDateToday } from "@/features/events/lib/event-date-context";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { Section } from "@/ui/section";
import { AppText } from "@/ui/text";
import type { CheckInPanelRow } from "../lib/attendee-presentation";
import { formatEventDate } from "../lib/format-event-date";
import type { AttendeeDetailModel } from "../repositories/attendee-repository";

type CheckInPanelProps = {
  /** Attended dates plus any date checked into anyway (`checkInPanelModel`). */
  rows: readonly CheckInPanelRow[];
  activeCheckIns: AttendeeDetailModel["activeCheckIns"];
  timezone: string;
  /** The list's selected event date — highlighted with the accent edge bar. */
  selectedDateId: string | null;
  /**
   * `actionable` — rows carry their own Check in / Undo controls.
   * `awaitingApproval` — a pending attendee: rows state it, no controls.
   * `blocked` — no action anywhere; `blockedReason` says why.
   */
  state: "actionable" | "awaitingApproval" | "blocked";
  blockedReason?: string;
  canPerform: boolean;
  canUndo: boolean;
  onCheckIn: (eventDateId: string | null) => void;
  onUndo: (eventDateId: string | null) => void;
  /** Opens the "check in for another date" sheet; absent when not offerable. */
  onOtherDates?: () => void;
};

/**
 * Check-in state per event date; every date owns its own aligned action. The
 * selected event date carries the accent edge treatment so the operator sees
 * at a glance which date the floor is working. Every action is an immediate
 * local transaction plus a durable outbox operation.
 */
export const CheckInPanel = ({
  rows,
  activeCheckIns,
  timezone,
  selectedDateId,
  state,
  blockedReason,
  canPerform,
  canUndo,
  onCheckIn,
  onUndo,
  onOtherDates,
}: CheckInPanelProps) => {
  const { theme } = useTheme();
  const connected = isConnected(useSyncStatus());

  return (
    <Section title="Check-in">
      {rows.map((date, index) => {
        const activeCheckIn = activeCheckIns.find(
          (candidate) => candidate.eventDateId === date.id,
        );
        const dateId = date.id === "" ? null : date.id;
        const selected =
          state === "actionable" &&
          date.id !== "" &&
          date.id === selectedDateId;
        const day = date.day ? formatEventDate(date.day, timezone) : null;
        const savedOnDevice = activeCheckIn?.pending === true && !connected;
        const isToday =
          date.day !== null &&
          date.day !== undefined &&
          isEventDateToday(
            { startsAt: date.day, endsAt: date.day },
            timezone,
            new Date(),
          );

        // "Sat 12 Jul · Today" — the action button already says "not checked
        // in", so the subtitle carries only the calendar context.
        const subtitleBits = [
          ...(date.attends ? [] : ["Not on this date"]),
          ...(activeCheckIn || !day ? [] : [day]),
        ];

        return (
          <View
            key={date.id || "event"}
            style={[
              styles.row,
              index < rows.length - 1 && {
                borderBottomColor: theme.colors.border,
                borderBottomWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            {selected ? (
              <View
                style={[
                  styles.selectedBar,
                  { backgroundColor: theme.colors.accent },
                ]}
              />
            ) : null}
            <View style={styles.rowInfo}>
              <AppText variant="listPrimary">{date.label}</AppText>
              {activeCheckIn ? (
                <View style={styles.checkedIn}>
                  <AppText
                    accessibilityLabel={`Checked in at ${formatEventDate(activeCheckIn.checkedInAt, timezone, { hour: "2-digit", hourCycle: "h23", minute: "2-digit" })}${activeCheckIn.checkedInByName ? ` by ${activeCheckIn.checkedInByName}` : ""}`}
                    style={{ color: theme.colors.success }}
                    variant="listSecondary"
                  >
                    {`Checked in at ${formatEventDate(activeCheckIn.checkedInAt, timezone, { hour: "2-digit", hourCycle: "h23", minute: "2-digit" })}`}
                  </AppText>
                  {savedOnDevice ? (
                    <View style={styles.savedNote}>
                      <Icon
                        color={theme.colors.pendingSync}
                        name="cloud-outline"
                        size="sm"
                      />
                      <AppText
                        style={{ color: theme.colors.pendingSync }}
                        variant="listSecondary"
                      >
                        {SAVED_ON_DEVICE_LABEL}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              ) : subtitleBits.length > 0 || isToday ? (
                <View style={styles.subtitleLine}>
                  <AppText color="secondaryText" variant="listSecondary">
                    {subtitleBits.join(" · ")}
                  </AppText>
                  {isToday ? (
                    <AppText color="accentText" variant="listSecondary">
                      {subtitleBits.length > 0 ? " · Today" : "Today"}
                    </AppText>
                  ) : null}
                </View>
              ) : null}
            </View>

            {state === "awaitingApproval" && !activeCheckIn ? (
              <AppText color="mutedText" variant="secondaryBody">
                Awaiting approval
              </AppText>
            ) : state === "actionable" ? (
              <View style={styles.action}>
                {activeCheckIn
                  ? canUndo && (
                      <Button
                        accessibilityLabel={`Undo check-in, ${date.label}`}
                        label="Undo"
                        onPress={() => onUndo(dateId)}
                        size="sm"
                        variant="ghostMuted"
                      />
                    )
                  : canPerform && (
                      <Button
                        accessibilityLabel={`Check in, ${date.label}`}
                        label="Check in"
                        onPress={() => onCheckIn(dateId)}
                        size="sm"
                        variant={selected ? "primary" : "secondary"}
                      />
                    )}
              </View>
            ) : null}
          </View>
        );
      })}

      {blockedReason ? (
        <View style={styles.note}>
          <AppText color="secondaryText" variant="listSecondary">
            {blockedReason}
          </AppText>
        </View>
      ) : null}

      {onOtherDates ? (
        <View style={[styles.other, { borderTopColor: theme.colors.border }]}>
          <Button
            accessibilityLabel="Check in for another date"
            label="Check in for another date…"
            onPress={onOtherDates}
            size="sm"
            variant="ghost"
          />
        </View>
      ) : null}
    </Section>
  );
};

const styles = StyleSheet.create({
  // A right-aligned action column: right edges line up across rows, and the
  // reserved width is kept small so "Checked in at HH:MM · Saved on this
  // device" fits on one line beside it.
  action: { alignItems: "flex-end", minWidth: 76 },
  // One line, like the design ("Checked in at 06:34 ☁ Saved on this device").
  // No flexWrap: Yoga gives wrap containers their min-content width inside a
  // flex-shrink parent, which wrapped the note onto its own line even when it
  // fit. On very narrow widths the note text shrinks instead.
  checkedIn: {
    alignItems: "center",
    columnGap: 8,
    flexDirection: "row",
    marginTop: 2,
  },
  note: { paddingBottom: 12, paddingTop: 4 },
  // Full-bleed hairline above the full-width action, separating it from the
  // per-date rows (the rows bleed the same way).
  other: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginHorizontal: -16,
    paddingBottom: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    // Bleed to the screen edge so the selected date's accent bar and tint span
    // the full width, like the list rows.
    marginHorizontal: -16,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowInfo: { flexShrink: 1, gap: 2 },
  savedNote: { alignItems: "center", flexDirection: "row", gap: 4 },
  subtitleLine: { flexDirection: "row" },
  selectedBar: {
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
    width: 4,
  },
});
