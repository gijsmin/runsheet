import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { formatEventDate } from "@/features/attendees/lib/format-event-date";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { MotionPressable } from "@/ui/motion";
import { Section } from "@/ui/section";
import { RunsheetSheet } from "@/ui/sheet";
import { AppText } from "@/ui/text";
import {
  type EventDateRow,
  eventDateLabel,
  isEventDateToday,
} from "../lib/event-date-context";

type EventDateSelectorProps = {
  dates: readonly EventDateRow[];
  selectedDateId: string | null;
  timezone: string;
  /** Check-ins per date — the sheet's subtitles. */
  countsByDate: ReadonlyMap<string, number>;
  onSelect: (dateId: string) => void;
};

/**
 * The list header's event-date context row: "Show Day 1 · Sat 12 Jul · Today ›"
 * opening the Event date sheet. Hidden entirely for zero-date events.
 */
export const EventDateSelector = ({
  dates,
  selectedDateId,
  timezone,
  countsByDate,
  onSelect,
}: EventDateSelectorProps) => {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = dates.find((date) => date.id === selectedDateId) ?? null;
  if (!selected) return null;

  const now = new Date();
  const selectedIsToday = isEventDateToday(selected, timezone, now);
  const selectedDay = formatEventDate(selected.startsAt, timezone);

  return (
    <>
      <MotionPressable
        accessibilityLabel={`Event date: ${eventDateLabel(selected, timezone)}, ${selectedDay}${selectedIsToday ? ", today" : ""}. Change date`}
        accessibilityRole="button"
        hitSlop={8}
        onPress={() => setOpen(true)}
        pressedScale={0.98}
        style={styles.trigger}
      >
        <Icon
          color={theme.colors.accentText}
          name="calendar-outline"
          size="md"
        />
        <AppText variant="bodyEmphasis">
          {`${eventDateLabel(selected, timezone)} · ${selectedDay}`}
        </AppText>
        {selectedIsToday ? (
          <AppText color="accentText" variant="bodyEmphasis">
            Today
          </AppText>
        ) : null}
        <Icon color={theme.colors.mutedText} name="chevron-forward" size="sm" />
      </MotionPressable>

      <RunsheetSheet
        headerAccessory={
          <MotionPressable
            accessibilityLabel="Done"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setOpen(false)}
          >
            <AppText color="accentText" variant="bodyEmphasis">
              Done
            </AppText>
          </MotionPressable>
        }
        onClose={() => setOpen(false)}
        title="Event date"
        visible={open}
      >
        <View style={styles.sheetBody}>
          <Section compact>
            {dates.map((date, index) => {
              const isSelected = date.id === selectedDateId;
              const count = countsByDate.get(date.id) ?? 0;
              const dateIsToday = isEventDateToday(date, timezone, now);
              const subtitleParts = [
                formatEventDate(date.startsAt, timezone),
                ...(count > 0 ? [`${count} checked in`] : []),
              ];
              return (
                <ListRow
                  accessibilityLabel={`${eventDateLabel(date, timezone)}, ${subtitleParts.join(", ")}${dateIsToday ? ", today" : ""}`}
                  accessibilityRole="radio"
                  key={date.id}
                  onPress={() => {
                    onSelect(date.id);
                    setOpen(false);
                  }}
                  right={
                    isSelected ? (
                      <Icon color={theme.colors.accentText} name="checkmark" />
                    ) : undefined
                  }
                  separator={index < dates.length - 1}
                  subtitle={
                    <>
                      {subtitleParts.join(" · ")}
                      {dateIsToday ? (
                        <AppText color="accentText" variant="listSecondary">
                          {" · Today"}
                        </AppText>
                      ) : null}
                    </>
                  }
                  title={eventDateLabel(date, timezone)}
                />
              );
            })}
          </Section>
        </View>
      </RunsheetSheet>
    </>
  );
};

const styles = StyleSheet.create({
  // 16pt inset so the Section renders as an inset card, not full-bleed rows.
  sheetBody: { paddingBottom: 8, paddingHorizontal: 16, paddingTop: 8 },
  trigger: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 36,
  },
});
