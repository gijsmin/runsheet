import { eq } from "drizzle-orm";
import { Stack } from "expo-router";
import { useState } from "react";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { outboxOperations } from "@/db/schema";
import { useLocalQuery } from "@/db/use-local-query";
import { countAttendeesForEvent } from "@/features/attendees/repositories/attendee-repository";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import {
  removeLocalEventData,
  resetEventSyncCursor,
} from "@/features/events/repositories/event-repository";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { clearBackoffs } from "@/sync/outbox-repository";
import { runSync } from "@/sync/sync-coordinator";
import {
  describeSyncStatus,
  SYNC_BANNER_LABELS,
  useSyncStatus,
} from "@/sync/sync-status-store";
import { Dialog } from "@/ui/dialog";
import { ListRow } from "@/ui/list-row";
import { Screen } from "@/ui/screen";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";

// Expo Router requires default exports for route files.
export default function SyncScreen() {
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();
  const status = useSyncStatus();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const eventId = activeEvent?.id ?? null;

  const localState = useLocalQuery(
    (db) => ({
      attendeeCount: eventId ? countAttendeesForEvent(db, eventId) : 0,
      eventPendingCount: eventId
        ? db
            .select({ id: outboxOperations.id })
            .from(outboxOperations)
            .where(eq(outboxOperations.eventId, eventId))
            .all().length
        : 0,
    }),
    [eventId],
    eventId ? [`attendees:${eventId}`, "outbox"] : ["outbox"],
  );

  const bannerState = describeSyncStatus(status);
  const statusKind =
    bannerState === "upToDate"
      ? "success"
      : bannerState === "offline"
        ? "offline"
        : bannerState === "conflict"
          ? "conflict"
          : bannerState === "failed"
            ? "destructive"
            : "pending";

  const triggerSync = (fullRefresh: boolean) => {
    if (!workspace || !accountId) return;
    const db = getDb();
    clearBackoffs(db);
    if (fullRefresh && eventId) {
      resetEventSyncCursor(db, workspace.id, eventId);
    }
    void runSync(
      {
        accountId,
        workspaceId: workspace.id,
        workspaceSlug: workspace.slug,
        eventId,
      },
      "retry",
    );
  };

  const removeEventData = () => {
    setConfirmRemove(false);
    if (!eventId) return;
    const removed = removeLocalEventData(getDb(), eventId);
    if (!removed) return;
    emitInvalidation(`attendees:${eventId}`, "outbox");
    if (workspace) emitInvalidation(`events:${workspace.id}`);
  };

  return (
    <>
      <Stack.Screen options={{ title: "Sync" }} />
      <Screen scroll>
        <Section title="Status">
          <ListRow
            right={
              <Status
                kind={statusKind}
                label={SYNC_BANNER_LABELS[bannerState]}
              />
            }
            title="Connection"
          />
          <ListRow
            separator
            subtitle={
              status.lastSyncAt
                ? new Date(status.lastSyncAt).toLocaleString()
                : "Never"
            }
            title="Last successful sync"
          />
          <ListRow
            subtitle={activeEvent?.name ?? "None selected"}
            title="Current event"
          />
        </Section>

        <Section title="Local data">
          <ListRow
            separator
            subtitle={String(localState.data?.attendeeCount ?? 0)}
            title="Downloaded attendees"
          />
          <ListRow
            separator
            subtitle={String(status.pendingCount)}
            title="Pending operations"
          />
          <ListRow
            separator
            subtitle={String(status.failedCount)}
            title="Failed operations"
          />
          <ListRow subtitle={String(status.conflictCount)} title="Conflicts" />
        </Section>

        <Section title="Actions">
          <ListRow
            onPress={() => triggerSync(false)}
            separator
            subtitle="Push queued changes and pull the latest data"
            title="Sync now"
          />
          <ListRow
            disabled={!eventId}
            onPress={() => triggerSync(true)}
            separator
            subtitle="Re-download this event from scratch"
            title="Refresh event data"
          />
          <ListRow
            destructive
            disabled={!eventId || (localState.data?.eventPendingCount ?? 0) > 0}
            onPress={() => setConfirmRemove(true)}
            subtitle={
              (localState.data?.eventPendingCount ?? 0) > 0
                ? "Unavailable while changes are queued"
                : "Frees local storage; re-download any time"
            }
            title="Remove local event data"
          />
        </Section>
      </Screen>

      <Dialog
        actions={[
          {
            label: "Remove local data",
            onPress: removeEventData,
            variant: "destructive",
          },
          {
            label: "Cancel",
            onPress: () => setConfirmRemove(false),
            variant: "secondary",
          },
        ]}
        message="Downloaded attendees for this event are removed from this device. Nothing changes on the server."
        onDismiss={() => setConfirmRemove(false)}
        title="Remove local event data?"
        visible={confirmRemove}
      />
    </>
  );
}
