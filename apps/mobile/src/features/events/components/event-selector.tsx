import { useRef, useState } from "react";
import {
  AccessibilityInfo,
  findNodeHandle,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { IconButton } from "@/ui/icon-button";
import { ListRow } from "@/ui/list-row";
import { MotionPressable, motion } from "@/ui/motion";
import { Section } from "@/ui/section";
import type { LocalEvent } from "../event.types";

type EventSelectorProps = {
  events: readonly LocalEvent[];
  activeEvent: LocalEvent | null;
  onSelect: (eventId: string) => void;
  attendeeCounts: ReadonlyMap<string, number>;
  onRefresh: () => void;
  refreshing: boolean;
};

const availabilitySubtitle = (
  event: LocalEvent,
  attendeeCount: number,
): string => {
  const count = `${attendeeCount} ${attendeeCount === 1 ? "attendee" : "attendees"}`;
  if (!event.lastSyncAt) return `${count} · not downloaded yet`;
  return `${count} · available offline · updated ${new Date(event.lastSyncAt).toLocaleString()}`;
};

/** Compact event context switcher shown above the attendee list. */
export const EventSelector = ({
  events,
  activeEvent,
  onSelect,
  attendeeCounts,
  onRefresh,
  refreshing,
}: EventSelectorProps) => {
  const { theme } = useTheme();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<View>(null);
  const headingRef = useRef<Text>(null);

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => {
      const handle = findNodeHandle(triggerRef.current);
      if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
    });
  };

  const focusHeading = () => {
    const handle = findNodeHandle(headingRef.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
  };

  return (
    <>
      <MotionPressable
        ref={triggerRef}
        accessibilityLabel={
          activeEvent ? `Event: ${activeEvent.name}` : "Choose an event"
        }
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        pressedScale={0.98}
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
        <Icon name="calendar-outline" size="sm" />
        <Text
          numberOfLines={1}
          style={[
            styles.triggerLabel,
            { color: theme.colors.text, fontSize: theme.fontSize.caption },
          ]}
        >
          {activeEvent?.name ?? "Choose an event"}
        </Text>
        <Icon name="chevron-down" size="sm" />
      </MotionPressable>

      <Modal
        animationType={reduceMotion ? "none" : "slide"}
        onRequestClose={close}
        onShow={focusHeading}
        presentationStyle="pageSheet"
        visible={open}
      >
        <SafeAreaView
          edges={["top", "bottom", "left", "right"]}
          style={[styles.sheet, { backgroundColor: theme.colors.background }]}
        >
          <View accessibilityViewIsModal style={styles.sheetHeader}>
            <Text
              accessibilityRole="header"
              ref={headingRef}
              style={{
                color: theme.colors.text,
                fontSize: theme.fontSize.heading,
                fontWeight: "600",
              }}
            >
              Events
            </Text>
            <IconButton
              accessibilityLabel="Close"
              icon="close"
              onPress={close}
            />
          </View>
          <Button
            label={refreshing ? "Checking for events…" : "Check for updates"}
            loading={refreshing}
            onPress={onRefresh}
            variant="secondary"
          />
          <ScrollView
            contentContainerStyle={styles.eventList}
            keyboardShouldPersistTaps="handled"
          >
            {events.length === 0 ? (
              <Text style={{ color: theme.colors.secondaryText }}>
                No events are available yet. Choose a workspace, then check for
                updates.
              </Text>
            ) : (
              <Section>
                {events.map((event, index) => (
                  <ListRow
                    key={event.id}
                    onPress={() => {
                      onSelect(event.id);
                      close();
                    }}
                    right={
                      event.id === activeEvent?.id ? (
                        <Animated.View entering={motion.zoomIn}>
                          <Icon
                            color={theme.colors.accentText}
                            name="checkmark"
                          />
                        </Animated.View>
                      ) : undefined
                    }
                    selected={event.id === activeEvent?.id}
                    separator={index < events.length - 1}
                    subtitle={availabilitySubtitle(
                      event,
                      attendeeCounts.get(event.id) ?? 0,
                    )}
                    title={event.name}
                  />
                ))}
              </Section>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  sheet: { flex: 1, padding: 16 },
  eventList: { paddingBottom: 24, paddingTop: 16 },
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
    minHeight: 44,
    paddingHorizontal: 10,
  },
  triggerLabel: { flexShrink: 1, fontWeight: "600" },
});
