import { FlashList } from "@shopify/flash-list";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { useLocalQuery } from "@/db/use-local-query";
import type { AttendeeListRowModel } from "@/features/attendees/attendee.types";
import { AttendeeFilterBar } from "@/features/attendees/components/attendee-filter-bar";
import { AttendeeListRowItem } from "@/features/attendees/components/attendee-list-row";
import { useAttendeesList } from "@/features/attendees/hooks/use-attendees-list";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import { countAttendeesByEvent } from "@/features/attendees/repositories/attendee-repository";
import { EventSelector } from "@/features/events/components/event-selector";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { userMessage } from "@/lib/app-error";
import { SyncBanner } from "@/sync/sync-banner";
import { runSync } from "@/sync/sync-coordinator";
import { useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetButton } from "@/ui/runsheet-button";
import { RunsheetIconButton } from "@/ui/runsheet-icon-button";
import { RunsheetScreen } from "@/ui/runsheet-screen";
import { RunsheetSearchField } from "@/ui/runsheet-search-field";

// Expo Router requires default exports for route files.
export default function AttendeesScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { events, activeEvent, selectEvent } = useActiveEvent();
  const guestlists = useEventGuestlists(activeEvent?.id ?? null);
  const list = useAttendeesList(workspace?.id ?? null, activeEvent?.id ?? null);
  const syncStatus = useSyncStatus();
  const { notice } = useLocalSearchParams<{ notice?: string }>();

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const attendeeCounts = useLocalQuery<ReadonlyMap<string, number>>(
    (db) =>
      workspace
        ? countAttendeesByEvent(db, workspace.id)
        : new Map<string, number>(),
    [workspace?.id],
    events.map((event): `attendees:${string}` => `attendees:${event.id}`),
  );
  const canCreate =
    activeEvent?.permissions.includes("attendee.create") ?? false;
  const hasFilters =
    list.search.trim().length > 0 ||
    list.statusFilter !== "all" ||
    list.guestlistFilter !== null;
  const emptyTitle = !activeEvent
    ? "No event selected"
    : activeEvent.lastSyncAt === null
      ? syncStatus.deviceOnline
        ? "Event not downloaded"
        : "Not available offline"
      : hasFilters
        ? "No matches"
        : "No attendees yet";
  const emptyDetail = !activeEvent
    ? "Choose an event above to load its guestlists."
    : activeEvent.lastSyncAt === null
      ? syncStatus.deviceOnline
        ? "Refresh to download this event for offline use."
        : "Reconnect, then refresh this event before using it offline."
      : hasFilters
        ? "Try changing the search or filters."
        : "This event currently has no attendees.";

  const refresh = useCallback(async () => {
    if (!workspace || !accountId) return;
    await runSync(
      {
        accountId,
        workspaceId: workspace.id,
        workspaceSlug: workspace.slug,
        eventId: activeEvent?.id ?? null,
      },
      "manual",
    );
  }, [workspace, accountId, activeEvent?.id]);

  const openDetail = useCallback(
    (localId: string) => {
      router.push(`/attendees/${localId}`);
    },
    [router],
  );

  const renderRow = useCallback(
    ({ item }: { item: AttendeeListRowModel }) => (
      <AttendeeListRowItem onPress={openDetail} row={item} />
    ),
    [openDetail],
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: "Attendees",
          ...(canCreate
            ? {
                headerRight: () => (
                  <RunsheetIconButton
                    accessibilityLabel="Add attendee"
                    icon="add"
                    onPress={() => router.push("/attendees/create")}
                  />
                ),
              }
            : {}),
        }}
      />
      <RunsheetScreen padded={false}>
        <SyncBanner />
        {notice ? (
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.notice,
              { backgroundColor: theme.colors.subtleSurface },
            ]}
          >
            <Text style={{ color: theme.colors.secondaryText }}>{notice}</Text>
          </View>
        ) : null}
        <View style={styles.controls}>
          <EventSelector
            activeEvent={activeEvent}
            attendeeCounts={attendeeCounts.data ?? new Map<string, number>()}
            events={events}
            onRefresh={() => void refresh()}
            onSelect={selectEvent}
            refreshing={syncStatus.phase !== "idle"}
          />
          <RunsheetSearchField
            accessibilityLabel="Search attendees"
            onChangeText={list.setSearch}
            placeholder="Search name, email, ID"
            value={list.search}
          />
        </View>
        <View style={styles.filters}>
          <AttendeeFilterBar
            guestlistFilter={list.guestlistFilter}
            guestlists={guestlists}
            onGuestlistFilter={list.setGuestlistFilter}
            onStatusFilter={list.setStatusFilter}
            statusFilter={list.statusFilter}
          />
        </View>
        {list.error ? (
          <View style={styles.emptyState}>
            <Text style={{ color: theme.colors.destructive }}>
              {userMessage(list.error)}
            </Text>
            <View style={styles.retry}>
              <RunsheetButton
                label="Try again"
                onPress={() => void refresh()}
                variant="secondary"
              />
            </View>
          </View>
        ) : list.rows === undefined ? (
          <View
            accessibilityLabel="Loading attendees"
            accessibilityRole="progressbar"
            style={styles.emptyState}
          >
            <ActivityIndicator color={theme.colors.accentText} />
          </View>
        ) : (
          <FlashList
            data={list.rows}
            keyExtractor={(item) => item.localId}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text
                  style={{
                    color: theme.colors.text,
                    fontSize: theme.fontSize.body,
                    fontWeight: "600",
                  }}
                >
                  {emptyTitle}
                </Text>
                <Text
                  style={[
                    styles.emptyDetail,
                    { color: theme.colors.secondaryText },
                  ]}
                >
                  {emptyDetail}
                </Text>
              </View>
            }
            onRefresh={() => void refresh()}
            refreshing={syncStatus.phase !== "idle"}
            renderItem={renderRow}
          />
        )}
      </RunsheetScreen>
    </>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  emptyDetail: { marginTop: 4, textAlign: "center" },
  emptyState: { alignItems: "center", padding: 40 },
  filters: { paddingBottom: 8 },
  notice: { paddingHorizontal: 16, paddingVertical: 10 },
  retry: { marginTop: 12 },
});
