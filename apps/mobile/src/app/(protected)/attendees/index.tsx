import { FlashList, type FlashListRef } from "@shopify/flash-list";
import {
  Stack,
  useLocalSearchParams,
  useRouter,
  useScrollToTop,
} from "expo-router";
import { memo, useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useAuth } from "@/auth/auth-provider";
import { useLocalQuery } from "@/db/use-local-query";
import type { AttendeeListRowModel } from "@/features/attendees/attendee.types";
import { AttendeeFilterSheet } from "@/features/attendees/components/attendee-filter-sheet";
import { AttendeeListRowItem } from "@/features/attendees/components/attendee-list-row";
import { useAttendeesList } from "@/features/attendees/hooks/use-attendees-list";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import {
  activeFilterCount,
  activeFilterSummary,
  DEFAULT_ATTENDEE_FILTER,
} from "@/features/attendees/lib/attendee-filter-model";
import { countAttendeesByEvent } from "@/features/attendees/repositories/attendee-repository";
import { EventSelector } from "@/features/events/components/event-selector";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { userMessage } from "@/lib/app-error";
import { SyncBanner } from "@/sync/sync-banner";
import { runSync } from "@/sync/sync-coordinator";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { IconButton } from "@/ui/icon-button";
import { motion } from "@/ui/motion";
import { Screen } from "@/ui/screen";
import { SearchField } from "@/ui/search-field";
import { AppText } from "@/ui/text";

const ListEmpty = memo(
  ({ title, detail }: { title: string; detail: string }) => (
    <View style={styles.emptyState}>
      <AppText variant="bodyEmphasis">{title}</AppText>
      <AppText color="secondaryText" style={styles.emptyDetail}>
        {detail}
      </AppText>
    </View>
  ),
);
ListEmpty.displayName = "ListEmpty";

// Stable reference — FlashList v2 is sensitive to prop identity.
const keyExtractor = (item: AttendeeListRowModel) => item.localId;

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
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Re-tapping the Attendees tab (or the iOS status bar) scrolls back to top.
  const listRef = useRef<FlashListRef<AttendeeListRowModel>>(null);
  useScrollToTop(listRef);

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
  const filterCount = activeFilterCount(list.filter);
  const filterSummary = activeFilterSummary(list.filter, guestlists);
  const hasFilters = list.search.trim().length > 0 || filterCount > 0;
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
        ? "Check for updates to download this event for offline use."
        : "Reconnect, then check for updates before using this event offline."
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

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  // Hoisted: 5,000 rows must not each subscribe to the sync store.
  const connected = isConnected(syncStatus);
  const renderRow = useCallback(
    ({ item }: { item: AttendeeListRowModel }) => (
      <AttendeeListRowItem
        connected={connected}
        onPress={openDetail}
        row={item}
      />
    ),
    [openDetail, connected],
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: "Attendees",
          headerTitle: () => (
            <Pressable
              accessibilityLabel="Attendees, tap to scroll to top"
              accessibilityRole="button"
              hitSlop={8}
              onPress={scrollToTop}
            >
              <AppText color="text" variant="navTitle">
                Attendees
              </AppText>
            </Pressable>
          ),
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
            <AppText color="secondaryText">{notice}</AppText>
          </Animated.View>
        ) : null}
        <View style={styles.controls}>
          <View style={styles.toolbarRow}>
            <View style={styles.eventSlot}>
              <EventSelector
                activeEvent={activeEvent}
                attendeeCounts={
                  attendeeCounts.data ?? new Map<string, number>()
                }
                events={events}
                onRefresh={onManualRefresh}
                onSelect={selectEvent}
                refreshing={refreshing}
              />
            </View>
            <IconButton
              accessibilityLabel={
                filterCount > 0 ? `Filters, ${filterCount} active` : "Filters"
              }
              badge={filterCount}
              icon="options-outline"
              onPress={() => setFiltersOpen(true)}
            />
          </View>
          <SearchField
            accessibilityLabel="Search attendees"
            onChangeText={list.setSearch}
            placeholder="Search name, email, ID"
            value={list.search}
          />
          {filterSummary ? (
            <View style={styles.summaryRow}>
              <AppText
                color="secondaryText"
                numberOfLines={1}
                style={styles.summaryText}
                variant="caption"
              >
                {filterSummary}
              </AppText>
              <Pressable
                accessibilityLabel="Clear all filters"
                accessibilityRole="button"
                hitSlop={12}
                onPress={() => list.setFilter(DEFAULT_ATTENDEE_FILTER)}
              >
                <AppText color="accentText" variant="caption">
                  Clear
                </AppText>
              </Pressable>
            </View>
          ) : null}
        </View>
        {list.error ? (
          <Animated.View entering={motion.fadeIn} style={styles.emptyState}>
            <AppText color="destructive">{userMessage(list.error)}</AppText>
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
              keyExtractor={keyExtractor}
              ref={listRef}
              ListEmptyComponent={
                <ListEmpty detail={emptyDetail} title={emptyTitle} />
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
      <AttendeeFilterSheet
        filter={list.filter}
        guestlists={guestlists}
        onApply={list.setFilter}
        onClose={() => setFiltersOpen(false)}
        visible={filtersOpen}
      />
    </>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  emptyDetail: { marginTop: 4, textAlign: "center" },
  emptyState: { alignItems: "center", padding: 40 },
  eventSlot: { flex: 1 },
  list: { flex: 1 },
  notice: { paddingHorizontal: 16, paddingVertical: 10 },
  retry: { marginTop: 12 },
  summaryRow: { alignItems: "center", flexDirection: "row", gap: 12 },
  summaryText: { flex: 1 },
  toolbarRow: { alignItems: "center", flexDirection: "row", gap: 8 },
});
