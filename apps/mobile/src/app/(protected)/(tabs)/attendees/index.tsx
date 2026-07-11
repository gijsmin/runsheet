import { FlashList } from "@shopify/flash-list";
import { Stack, useRouter } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { useAttendeesList } from "@/features/attendees/hooks/use-attendees-list";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import { AttendeeFilterBar } from "@/features/attendees/components/attendee-filter-bar";
import { AttendeeListRowItem } from "@/features/attendees/components/attendee-list-row";
import type { AttendeeListRowModel } from "@/features/attendees/attendee.types";
import { EventSelector } from "@/features/events/components/event-selector";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { userMessage } from "@/lib/app-error";
import { SyncBanner } from "@/sync/sync-banner";
import { runSync } from "@/sync/sync-coordinator";
import { useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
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

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const canCreate =
    activeEvent?.permissions.includes("attendee.create") ?? false;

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
        <View style={styles.controls}>
          <EventSelector
            activeEvent={activeEvent}
            events={events}
            onSelect={selectEvent}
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
          </View>
        ) : (
          <FlashList
            data={list.rows ?? []}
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
                  {activeEvent ? "No attendees" : "No event selected"}
                </Text>
                <Text
                  style={[
                    styles.emptyDetail,
                    { color: theme.colors.secondaryText },
                  ]}
                >
                  {activeEvent
                    ? list.search.length > 0
                      ? "Nothing matches this search."
                      : "Pull to refresh to download this event."
                    : "Choose an event above to load its guestlists."}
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
});
