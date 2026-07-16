import { Stack, useRouter } from "expo-router";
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
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { AppText } from "@/ui/text";

const availabilitySubtitle = (
  event: LocalEvent,
  attendeeCount: number,
): string => {
  const count = `${attendeeCount} ${attendeeCount === 1 ? "attendee" : "attendees"}`;
  if (!event.lastSyncAt) return `${count} · not downloaded yet`;
  return `${count} · updated ${formatRelativeTime(event.lastSyncAt, Date.now())}`;
};

// Expo Router requires default exports for route files.
export default function SelectedEventScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { events, activeEvent, selectEvent } = useActiveEvent();
  const syncStatus = useSyncStatus();
  const [manualRefreshing, setManualRefreshing] = useState(false);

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

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "Selected event" }} />
      <Screen maxContentWidth={CONTENT_MAX_WIDTH.form} padded={false} scroll>
        <View style={styles.refresh}>
          <Button
            label={refreshing ? "Checking for events…" : "Check for updates"}
            loading={refreshing}
            onPress={refresh}
            variant="secondary"
          />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" scrollEnabled={false}>
          {events.length === 0 ? (
            <View style={styles.empty}>
              <AppText color="secondaryText">
                No events are available yet. Choose a workspace, then check for
                updates.
              </AppText>
            </View>
          ) : (
            events.map((event, index) => (
              <ListRow
                key={event.id}
                onPress={() => {
                  selectEvent(event.id);
                  router.back();
                }}
                right={
                  event.id === activeEvent?.id ? (
                    <Icon color={theme.colors.accentText} name="checkmark" />
                  ) : undefined
                }
                selected={event.id === activeEvent?.id}
                separator={index < events.length - 1}
                subtitle={availabilitySubtitle(
                  event,
                  attendeeCounts.data?.get(event.id) ?? 0,
                )}
                title={event.name}
              />
            ))
          )}
        </ScrollView>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  empty: { padding: 16 },
  refresh: { padding: 16 },
});
