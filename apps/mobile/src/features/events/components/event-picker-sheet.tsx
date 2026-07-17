import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { useLocalQuery } from "@/db/use-local-query";
import { countAttendeesByEvent } from "@/features/attendees/repositories/attendee-repository";
import type { LocalEvent } from "@/features/events/event.types";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { runSync } from "@/sync/sync-coordinator";
import { useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "@/ui/icon";
import { IconButton } from "@/ui/icon-button";
import { ListRow } from "@/ui/list-row";
import { SearchField } from "@/ui/search-field";
import { Section } from "@/ui/section";
import { RunsheetSheet } from "@/ui/sheet";
import { AppText } from "@/ui/text";

const availabilitySubtitle = (
  event: LocalEvent,
  attendeeCount: number,
): string => {
  const count = `${attendeeCount} ${attendeeCount === 1 ? "attendee" : "attendees"}`;
  if (!event.lastSyncAt) return `${count} · not downloaded yet`;
  return `${count} · updated ${formatRelativeTime(event.lastSyncAt, Date.now())}`;
};

type EventPickerSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/** Bottom-sheet event switcher (Account → Event, offline shell's way out). */
export const EventPickerSheet = ({
  visible,
  onClose,
}: EventPickerSheetProps) => {
  const { theme } = useTheme();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { events, activeEvent, selectEvent } = useActiveEvent();
  const syncStatus = useSyncStatus();
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const attendeeCounts = useLocalQuery(
    (db) =>
      workspace
        ? countAttendeesByEvent(db, workspace.id)
        : new Map<string, number>(),
    [workspace?.id],
    events.map((event): `attendees:${string}` => `attendees:${event.id}`),
  );
  const refreshing = manualRefreshing || syncStatus.phase !== "idle";

  const refresh = useCallback(() => {
    if (!workspace || !accountId) return;
    setManualRefreshing(true);
    void runSync(
      {
        accountId,
        workspaceId: workspace.id,
        workspaceSlug: workspace.slug,
        eventId: activeEvent?.id ?? null,
      },
      "manual",
    ).finally(() => setManualRefreshing(false));
  }, [workspace, accountId, activeEvent?.id]);

  const term = search.trim().toLowerCase();
  const visibleEvents =
    term.length === 0
      ? events
      : events.filter((event) => event.name.toLowerCase().includes(term));

  return (
    <RunsheetSheet
      headerAccessory={
        <IconButton
          accessibilityLabel={
            refreshing ? "Checking for events" : "Check for updates"
          }
          disabled={refreshing}
          icon={refreshing ? "hourglass-outline" : "refresh"}
          onPress={refresh}
        />
      }
      onClose={onClose}
      title="Event"
      visible={visible}
    >
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={styles.body}>
          <View style={styles.search}>
            <SearchField
              accessibilityLabel="Search events"
              background="surface"
              onChangeText={setSearch}
              placeholder="Search events"
              value={search}
            />
          </View>
          {visibleEvents.length === 0 ? (
            <View style={styles.empty}>
              <AppText color="secondaryText">
                {events.length === 0
                  ? "No events are available yet. Choose a workspace, then check for updates."
                  : "No events match this search."}
              </AppText>
            </View>
          ) : (
            <Section compact>
              {visibleEvents.map((event, index) => (
                <ListRow
                  key={event.id}
                  onPress={() => {
                    selectEvent(event.id);
                    onClose();
                  }}
                  right={
                    event.id === activeEvent?.id ? (
                      <Icon color={theme.colors.accentText} name="checkmark" />
                    ) : undefined
                  }
                  selected={event.id === activeEvent?.id}
                  separator={index < visibleEvents.length - 1}
                  subtitle={availabilitySubtitle(
                    event,
                    attendeeCounts.data?.get(event.id) ?? 0,
                  )}
                  title={event.name}
                />
              ))}
            </Section>
          )}
        </View>
      </ScrollView>
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  body: { paddingBottom: 16, paddingHorizontal: 16, paddingTop: 8 },
  empty: { paddingVertical: 16 },
  search: { marginBottom: 12 },
});
