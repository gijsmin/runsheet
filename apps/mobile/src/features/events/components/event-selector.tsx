import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetIcon } from "@/ui/runsheet-icon";
import { RunsheetListRow } from "@/ui/runsheet-list-row";
import { RunsheetSection } from "@/ui/runsheet-section";
import type { LocalEvent } from "../event.types";

type EventSelectorProps = {
  events: readonly LocalEvent[];
  activeEvent: LocalEvent | null;
  onSelect: (eventId: string) => void;
};

const availabilitySubtitle = (event: LocalEvent): string => {
  if (!event.lastSyncAt) return "Not downloaded yet";
  return `Available offline · synced ${new Date(event.lastSyncAt).toLocaleString()}`;
};

/** Compact event context switcher shown above the attendee list. */
export const EventSelector = ({
  events,
  activeEvent,
  onSelect,
}: EventSelectorProps) => {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityLabel={
          activeEvent ? `Event: ${activeEvent.name}` : "Choose an event"
        }
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: pressed
              ? theme.colors.pressedRow
              : theme.colors.subtleSurface,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <RunsheetIcon name="calendar-outline" size="sm" />
        <Text
          numberOfLines={1}
          style={[
            styles.triggerLabel,
            { color: theme.colors.text, fontSize: theme.fontSize.caption },
          ]}
        >
          {activeEvent?.name ?? "Choose an event"}
        </Text>
        <RunsheetIcon name="chevron-down" size="sm" />
      </Pressable>

      <Modal
        animationType="slide"
        onRequestClose={() => setOpen(false)}
        presentationStyle="pageSheet"
        visible={open}
      >
        <View
          style={[styles.sheet, { backgroundColor: theme.colors.background }]}
        >
          <View style={styles.sheetHeader}>
            <Text
              accessibilityRole="header"
              style={{
                color: theme.colors.text,
                fontSize: theme.fontSize.heading,
                fontWeight: "600",
              }}
            >
              Events
            </Text>
            <Pressable
              accessibilityLabel="Close"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setOpen(false)}
            >
              <RunsheetIcon name="close" />
            </Pressable>
          </View>
          {events.length === 0 ? (
            <Text style={{ color: theme.colors.secondaryText }}>
              No events available yet — sync runs after selecting a workspace.
            </Text>
          ) : (
            <RunsheetSection>
              {events.map((event, index) => (
                <RunsheetListRow
                  key={event.id}
                  onPress={() => {
                    onSelect(event.id);
                    setOpen(false);
                  }}
                  right={
                    event.id === activeEvent?.id ? (
                      <RunsheetIcon
                        color={theme.colors.accent}
                        name="checkmark"
                      />
                    ) : undefined
                  }
                  selected={event.id === activeEvent?.id}
                  separator={index < events.length - 1}
                  subtitle={availabilitySubtitle(event)}
                  title={event.name}
                />
              ))}
            </RunsheetSection>
          )}
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  sheet: { flex: 1, padding: 16 },
  sheetHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  trigger: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 10,
  },
  triggerLabel: { flexShrink: 1, fontWeight: "600" },
});
