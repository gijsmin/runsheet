import { FlashList } from "@shopify/flash-list";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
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
import { Button } from "@/ui/button";
import { IconButton } from "@/ui/icon-button";
import { motion } from "@/ui/motion";
import { Screen } from "@/ui/screen";
import { SearchField } from "@/ui/search-field";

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
  const [manualRefreshing, setManualRefreshing] = useState(false);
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

  const onManualRefresh = useCallback(() => {
    setManualRefreshing(true);
    void refresh().finally(() => setManualRefreshing(false));
  }, [refresh]);
  const refreshing = manualRefreshing || syncStatus.phase !== "idle";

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
                  <IconButton
                    accessibilityLabel="Add attendee"
                    icon="add"
                    onPress={() => router.push("/attendees/create")}
                  />
                ),
              }
            : {}),
        }}
      />
      <Screen padded={false}>
        <SyncBanner />
        {notice ? (
          <Animated.View
            accessibilityLiveRegion="polite"
            entering={motion.settleIn}
            style={[
              styles.notice,
              { backgroundColor: theme.colors.subtleSurface },
            ]}
          >
            <Text style={{ color: theme.colors.secondaryText }}>{notice}</Text>
          </Animated.View>
        ) : null}
        <View style={styles.controls}>
          <EventSelector
            activeEvent={activeEvent}
            attendeeCounts={attendeeCounts.data ?? new Map<string, number>()}
            events={events}
            onRefresh={onManualRefresh}
            onSelect={selectEvent}
            refreshing={refreshing}
          />
          <SearchField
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
          <Animated.View entering={motion.fadeIn} style={styles.emptyState}>
            <Text style={{ color: theme.colors.destructive }}>
              {userMessage(list.error)}
            </Text>
            <View style={styles.retry}>
              <Button
                label="Try again"
                onPress={onManualRefresh}
                variant="secondary"
              />
            </View>
          </Animated.View>
        ) : list.rows === undefined ? (
          <Animated.View
            accessibilityLabel="Loading attendees"
            accessibilityRole="progressbar"
            entering={motion.fadeIn}
            style={styles.emptyState}
          >
            <ActivityIndicator color={theme.colors.accentText} />
          </Animated.View>
        ) : (
          <Animated.View entering={motion.fadeIn} style={styles.list}>
            <FlashList
              data={list.rows}
              keyExtractor={(item) => item.localId}
              ListEmptyComponent={
                <Animated.View
                  entering={motion.fadeIn}
                  key={`${emptyTitle}:${emptyDetail}`}
                  style={styles.emptyState}
                >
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
                </Animated.View>
              }
              refreshControl={
                <RefreshControl
                  colors={[theme.colors.accent]}
                  onRefresh={onManualRefresh}
                  progressBackgroundColor={theme.colors.elevatedSurface}
                  refreshing={refreshing}
                  tintColor={theme.colors.accentText}
                  title={refreshing ? "Syncing…" : "Pull to sync"}
                  titleColor={theme.colors.secondaryText}
                />
              }
              renderItem={renderRow}
            />
          </Animated.View>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  emptyDetail: { marginTop: 4, textAlign: "center" },
  emptyState: { alignItems: "center", padding: 40 },
  filters: { paddingBottom: 8 },
  list: { flex: 1 },
  notice: { paddingHorizontal: 16, paddingVertical: 10 },
  retry: { marginTop: 12 },
});
