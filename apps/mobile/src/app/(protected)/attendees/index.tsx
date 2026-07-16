import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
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
import { AttendeeDetailView } from "@/features/attendees/components/attendee-detail-view";
import { AttendeeFilterSheet } from "@/features/attendees/components/attendee-filter-sheet";
import { AttendeeListRowItem } from "@/features/attendees/components/attendee-list-row";
import { useAttendeesList } from "@/features/attendees/hooks/use-attendees-list";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import {
  activeFilterCount,
  activeFilterSummary,
  DEFAULT_ATTENDEE_FILTER,
} from "@/features/attendees/lib/attendee-filter-model";
import {
  attendeeCountsLine,
  attendeeZeroLine,
  type OverviewEmptyModel,
  overviewEmptyModel,
} from "@/features/attendees/lib/attendee-presentation";
import {
  type CheckInStats,
  countCheckInStats,
  countCheckInsByDate,
} from "@/features/attendees/repositories/attendee-repository";
import { EventDateSelector } from "@/features/events/components/event-date-selector";
import { EventPickerSheet } from "@/features/events/components/event-picker-sheet";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useSelectedEventDate } from "@/features/events/hooks/use-selected-event-date";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { userMessage } from "@/lib/app-error";
import { SyncBanner } from "@/sync/sync-banner";
import { runSync } from "@/sync/sync-coordinator";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Fab } from "@/ui/fab";
import { IconButton } from "@/ui/icon-button";
import { useSplitView } from "@/ui/layout/use-width-class";
import { motion } from "@/ui/motion";
import { Screen } from "@/ui/screen";
import { ScreenHeader } from "@/ui/screen-header";
import { SearchField } from "@/ui/search-field";
import { AppText } from "@/ui/text";

type RosterEmptyProps = {
  model: OverviewEmptyModel;
  canCreate: boolean;
  onAddAttendee: () => void;
  onClearSearch: () => void;
  onResetFilters: () => void;
  onCheckForUpdates: () => void;
};

/** The roster's empty views, one per `OverviewEmptyModel` kind. */
const RosterEmpty = memo(
  ({
    model,
    canCreate,
    onAddAttendee,
    onClearSearch,
    onResetFilters,
    onCheckForUpdates,
  }: RosterEmptyProps) => {
    let body: ReactNode;
    switch (model.kind) {
      case "noEvent":
        body = (
          <EmptyState
            detail="Choose an event under Account to load its guestlists."
            icon="calendar-outline"
            title="No event selected"
          />
        );
        break;
      case "notDownloaded":
        body = (
          <EmptyState
            action={{ label: "Check for updates", onPress: onCheckForUpdates }}
            detail="Check for updates to download this event for offline use."
            icon="cloud-download-outline"
            title="Event not downloaded"
          />
        );
        break;
      case "notAvailableOffline":
        body = (
          <EmptyState
            detail="Reconnect, then check for updates before using this event offline."
            icon="cloud-offline-outline"
            title="Not available offline"
          />
        );
        break;
      case "search":
        body = (
          <EmptyState
            action={{ label: "Clear search", onPress: onClearSearch }}
            detail={`No results for “${model.term}”. Try another search.`}
            icon="search-outline"
            title="No attendees found"
          />
        );
        break;
      case "filters":
        body = (
          <EmptyState
            action={{ label: "Reset filters", onPress: onResetFilters }}
            detail="No attendees match these filters."
            icon="filter"
            title="No attendees found"
          />
        );
        break;
      default:
        body = (
          <EmptyState
            detail="Add the first attendee to this event."
            icon="list-outline"
            title="No attendees yet"
            {...(canCreate
              ? { action: { label: "Add attendee", onPress: onAddAttendee } }
              : {})}
          />
        );
        break;
    }
    return <View style={styles.rosterEmpty}>{body}</View>;
  },
);
RosterEmpty.displayName = "RosterEmpty";

// Stable reference — FlashList v2 is sensitive to prop identity.
const keyExtractor = (item: AttendeeListRowModel) => item.localId;

const EMPTY_STATS: CheckInStats = { checkedIn: 0, remaining: 0 };

// Expo Router requires default exports for route files.
export default function AttendeesScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();
  const guestlists = useEventGuestlists(activeEvent?.id ?? null);
  const dateContext = useSelectedEventDate(activeEvent);
  const list = useAttendeesList(
    workspace?.id ?? null,
    activeEvent?.id ?? null,
    dateContext.selectedDateId,
  );
  const syncStatus = useSyncStatus();
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const { notice, selected } = useLocalSearchParams<{
    notice?: string;
    selected?: string;
  }>();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [eventPickerOpen, setEventPickerOpen] = useState(false);
  const listRef = useRef<FlashListRef<AttendeeListRowModel>>(null);

  // Split view (iPad, expanded widths): selection renders in the right pane
  // instead of pushing the detail route. Plain state survives rotation — the
  // route never remounts on a dimension change.
  const splitCapable = useSplitView();
  const split = splitCapable;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    // Route↔pane handoff: a pushed detail redirects here with ?selected=…
    // when the window turns expanded (and iPad deep links land the same way).
    if (selected) setSelectedId(selected);
  }, [selected]);

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const eventId = activeEvent?.id ?? null;
  const workspaceId = workspace?.id ?? null;
  const timezone = activeEvent?.timezone ?? "UTC";

  const statsQuery = useLocalQuery(
    (db) =>
      workspaceId && eventId
        ? countCheckInStats(db, {
            workspaceId,
            eventId,
            selectedDateId: dateContext.selectedDateId,
          })
        : EMPTY_STATS,
    [workspaceId, eventId, dateContext.selectedDateId],
    eventId ? [`attendees:${eventId}`] : [],
  );
  const dateCountsQuery = useLocalQuery(
    (db) =>
      workspaceId && eventId
        ? countCheckInsByDate(db, { workspaceId, eventId })
        : new Map<string, number>(),
    [workspaceId, eventId],
    eventId ? [`attendees:${eventId}`] : [],
  );

  const canCreate =
    activeEvent?.permissions.includes("attendee.create") ?? false;
  const filterCount = activeFilterCount(list.filter);
  const filterSummary = activeFilterSummary(list.filter, guestlists);
  const hasFilters = list.search.trim().length > 0 || filterCount > 0;
  const emptyModel = overviewEmptyModel({
    hasEvent: activeEvent != null,
    downloaded: activeEvent?.lastSyncAt != null,
    deviceOnline: syncStatus.deviceOnline,
    searchTerm: list.search,
    filterCount,
  });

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
  // Only user-initiated pulls animate the RefreshControl. Background syncs
  // (a write's push, a foreground trigger) must not yank the list down —
  // healthy delivery is silent; problem states speak through the banner.
  const refreshing = manualRefreshing;

  const openDetail = useCallback(
    (localId: string) => {
      if (split) {
        setSelectedId(localId);
        return;
      }
      router.push(`/attendees/${localId}`);
    },
    [router, split],
  );

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  // Hoisted: 5,000 rows must not each subscribe to the sync store.
  const connected = isConnected(syncStatus);
  const paneSelectedId = split ? selectedId : null;
  const renderRow = useCallback(
    ({ item }: { item: AttendeeListRowModel }) => (
      <AttendeeListRowItem
        connected={connected}
        onPress={openDetail}
        row={item}
        selected={paneSelectedId === item.localId}
        timezone={timezone}
      />
    ),
    [openDetail, connected, timezone, paneSelectedId],
  );

  const rows = list.rows;
  const counts = attendeeCountsLine({
    filtered: hasFilters,
    stats: statsQuery.data ?? EMPTY_STATS,
    resultCount: rows?.length ?? 0,
    resultCheckedIn:
      rows?.filter((row) => row.checkedInAt !== null).length ?? 0,
  });
  const zeroLine =
    rows !== undefined &&
    rows.length === 0 &&
    (emptyModel.kind === "search" ||
      emptyModel.kind === "filters" ||
      emptyModel.kind === "noAttendees")
      ? attendeeZeroLine(emptyModel.kind)
      : null;

  const onClearSearch = useCallback(() => list.setSearch(""), [list.setSearch]);
  const onResetFilters = useCallback(
    () => list.setFilter(DEFAULT_ATTENDEE_FILTER),
    [list.setFilter],
  );
  const onAddAttendee = useCallback(
    () => router.push("/attendees/create"),
    [router],
  );

  // A selected-but-never-synced event with no connection is a dead end the
  // roster chrome would misrepresent — no search, no counts, no add. Render
  // the dedicated offline shell instead (design: offline-launch-no-data;
  // the design's "< Events" back has no events root here, so the event name
  // is the context and "Choose another event" is the way out).
  const offlineShell =
    emptyModel.kind === "notAvailableOffline" && activeEvent ? (
      <View style={styles.offlineShell}>
        <ScreenHeader title={activeEvent.name} />
        <View style={styles.offlineBody}>
          <EmptyState
            detail="Connect to the internet to download this event."
            icon="cloud-offline-outline"
            iconColor="pendingSync"
            title="Event data isn’t available offline"
          >
            <View style={styles.offlineActions}>
              <View style={styles.offlineRetry}>
                <Button label="Try again" onPress={onManualRefresh} />
              </View>
              <Button
                label="Choose another event"
                onPress={() => setEventPickerOpen(true)}
                variant="ghost"
              />
            </View>
          </EmptyState>
        </View>
      </View>
    ) : null;

  // The roster column: header, list, and the add action. In the split view it
  // becomes the left pane; on compact widths it is the whole screen.
  const roster = offlineShell ?? (
    <>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Pressable
            accessibilityLabel={`${activeEvent?.name ?? "Attendees"}, tap to scroll to top`}
            accessibilityRole="button"
            hitSlop={8}
            onPress={scrollToTop}
            style={styles.titleSlot}
          >
            <AppText
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              numberOfLines={1}
              variant="largeTitle"
            >
              {activeEvent?.name ?? "Attendees"}
            </AppText>
          </Pressable>
          <IconButton
            accessibilityLabel="Account"
            color={theme.colors.accentText}
            icon="person-outline"
            onPress={() => router.push("/account")}
          />
        </View>
        <EventDateSelector
          countsByDate={dateCountsQuery.data ?? new Map<string, number>()}
          dates={dateContext.dates}
          onSelect={dateContext.setSelectedDateId}
          selectedDateId={dateContext.selectedDateId}
          timezone={timezone}
        />
        <View style={styles.searchRow}>
          <View style={styles.searchSlot}>
            <SearchField
              accessibilityLabel="Search attendees"
              onChangeText={list.setSearch}
              placeholder="Search attendees"
              value={list.search}
            />
          </View>
          <IconButton
            accessibilityLabel={
              filterSummary
                ? `Filters, ${filterCount} active: ${filterSummary}`
                : "Filters"
            }
            badge={filterCount}
            color={theme.colors.accentText}
            icon="filter"
            onPress={() => setFiltersOpen(true)}
            surface
          />
        </View>
        <SyncBanner />
        {activeEvent && activeEvent.lastSyncAt !== null ? (
          <View accessible style={styles.countsRow}>
            {zeroLine ? (
              <AppText color="secondaryText" variant="secondaryBody">
                {zeroLine.count !== null ? (
                  <AppText variant="bodyEmphasis">{`${zeroLine.count} `}</AppText>
                ) : null}
                {zeroLine.label}
              </AppText>
            ) : (
              <AppText color="secondaryText" variant="secondaryBody">
                <AppText variant="bodyEmphasis">{`${counts.leadCount} `}</AppText>
                {`${counts.leadLabel} · `}
                <AppText variant="bodyEmphasis">{`${counts.tailCount} `}</AppText>
                {counts.tailLabel}
              </AppText>
            )}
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
      ) : rows === undefined ? (
        <Animated.View
          accessibilityLabel="Loading attendees"
          accessibilityRole="progressbar"
          entering={motion.fadeIn}
          style={styles.emptyState}
        >
          <ActivityIndicator color={theme.colors.accentText} />
        </Animated.View>
      ) : (
        <Animated.View
          entering={motion.fadeIn}
          style={[styles.list, { backgroundColor: theme.colors.surface }]}
        >
          <FlashList
            data={rows}
            keyboardShouldPersistTaps="handled"
            keyExtractor={keyExtractor}
            // flash-list 2.0.2's default scroll anchoring can pin the layout
            // after the result set shrinks (search), the screen loses focus,
            // and the set grows back — leaving one rendered row for 30-row
            // data. Search/filter lists jump to top anyway; anchoring off.
            maintainVisibleContentPosition={{ disabled: true }}
            ref={listRef}
            ListEmptyComponent={
              <RosterEmpty
                canCreate={canCreate}
                model={emptyModel}
                onAddAttendee={onAddAttendee}
                onCheckForUpdates={onManualRefresh}
                onClearSearch={onClearSearch}
                onResetFilters={onResetFilters}
              />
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
      {canCreate ? (
        <Fab
          accessibilityLabel="Add attendee"
          onPress={() => router.push("/attendees/create")}
        />
      ) : null}
    </>
  );

  return (
    <Screen edges={["top", "left", "right"]} padded={false} surface>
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
      {split ? (
        <View style={styles.split}>
          <View style={styles.rosterPane}>{roster}</View>
          <View
            style={[styles.divider, { backgroundColor: theme.colors.border }]}
          />
          <View
            style={[
              styles.detailPane,
              { backgroundColor: theme.colors.background },
            ]}
          >
            {selectedId ? (
              <AttendeeDetailView
                embedded
                key={selectedId}
                localId={selectedId}
              />
            ) : (
              <View style={styles.emptyPane}>
                <EmptyState
                  detail="Choose someone from the list to see their details."
                  icon="person-outline"
                  title="Select an attendee"
                />
              </View>
            )}
          </View>
        </View>
      ) : (
        roster
      )}
      <EventPickerSheet
        onClose={() => setEventPickerOpen(false)}
        visible={eventPickerOpen}
      />
      <AttendeeFilterSheet
        eventId={eventId}
        filter={list.filter}
        guestlists={guestlists}
        onApply={list.setFilter}
        onClose={() => setFiltersOpen(false)}
        search={list.search}
        selectedDateId={dateContext.selectedDateId}
        visible={filtersOpen}
        workspaceId={workspaceId}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  countsRow: { paddingBottom: 4 },
  detailPane: { flex: 1 },
  divider: { width: StyleSheet.hairlineWidth },
  emptyPane: { alignItems: "center", flex: 1, justifyContent: "center" },
  emptyState: { alignItems: "center", padding: 40 },
  offlineActions: { gap: 4 },
  // Optical upper-center, matching the design's block position.
  offlineBody: { flex: 1, justifyContent: "center", marginBottom: 60 },
  offlineRetry: { alignSelf: "center", minWidth: 220 },
  offlineShell: { flex: 1, paddingHorizontal: 16, paddingTop: 4 },
  // Sits the empty column at the design's vertical position within the list
  // viewport (icon ≈ halfway down the screen).
  rosterEmpty: { paddingBottom: 40, paddingTop: 180 },
  header: { gap: 6, paddingHorizontal: 16, paddingBottom: 8, paddingTop: 4 },
  list: { flex: 1 },
  notice: { paddingHorizontal: 16, paddingVertical: 10 },
  // Wide enough for full names and trailing check-in times on both iPad
  // orientations; the detail pane keeps the remainder.
  rosterPane: { flexBasis: "40%", flexGrow: 0, flexShrink: 0, minWidth: 360 },
  split: { flex: 1, flexDirection: "row" },
  retry: { marginTop: 12 },
  searchRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  searchSlot: { flex: 1 },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  titleSlot: { flex: 1 },
});
