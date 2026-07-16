import { eq } from "drizzle-orm";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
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
import { AppError, userMessage } from "@/lib/app-error";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { clearBackoffs } from "@/sync/outbox-repository";
import { runSync } from "@/sync/sync-coordinator";
import {
  describeSyncStatus,
  SYNC_BANNER_LABELS,
  useSyncStatus,
} from "@/sync/sync-status-store";
import { Dialog } from "@/ui/dialog";
import { ListRow } from "@/ui/list-row";
import { RunsheetSheet } from "@/ui/sheet";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";

type SavedDataSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/** Bottom sheet for offline-data status and sync actions (Account → Offline data). */
export const SavedDataSheet = ({ visible, onClose }: SavedDataSheetProps) => {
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
  const statusExplanation = status.authPaused
    ? "Sign in again to send the updates saved on this device."
    : status.lastError
      ? userMessage(
          new AppError({
            category: status.lastError.category,
            message: status.lastError.message,
          }),
        )
      : null;
  const statusKind =
    bannerState === "upToDate"
      ? "success"
      : bannerState === "offline"
        ? "offline"
        : bannerState === "conflict"
          ? "conflict"
          : bannerState === "failed"
            ? "attention"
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
    <RunsheetSheet onClose={onClose} title="Offline data" visible={visible}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={styles.body}>
          <Section compact title="Saving status">
            <ListRow
              right={
                <Status
                  kind={statusKind}
                  label={SYNC_BANNER_LABELS[bannerState]}
                />
              }
              separator
              title="Current status"
            />
            <ListRow
              separator
              subtitle={
                status.lastSyncAt
                  ? formatRelativeTime(status.lastSyncAt, Date.now())
                  : "Not yet"
              }
              title="Last saved online"
            />
            {statusExplanation ? (
              <ListRow
                separator
                subtitle={statusExplanation}
                title="What happened"
              />
            ) : null}
            <ListRow
              subtitle={activeEvent?.name ?? "None selected"}
              title="Current event"
            />
          </Section>

          <Section compact title="On this device">
            <ListRow
              separator
              subtitle={String(localState.data?.attendeeCount ?? 0)}
              title="Attendees available offline"
            />
            <ListRow
              separator
              subtitle={String(status.pendingCount)}
              title="Updates not yet online"
            />
            <ListRow
              separator
              subtitle={String(status.failedCount)}
              title="Updates that need attention"
            />
            <ListRow
              subtitle={String(status.conflictCount)}
              title="Choices waiting for you"
            />
          </Section>

          <Section compact title="Actions">
            <ListRow
              onPress={() => triggerSync(false)}
              separator
              subtitle="Send your updates and get the latest information"
              title="Update online now"
            />
            <ListRow
              disabled={!eventId}
              onPress={() => triggerSync(true)}
              separator
              subtitle="Replace the downloaded copy with the latest information; updates saved on this device are kept"
              title="Download event again"
            />
            <ListRow
              destructive
              disabled={
                !eventId || (localState.data?.eventPendingCount ?? 0) > 0
              }
              onPress={() => setConfirmRemove(true)}
              subtitle={
                (localState.data?.eventPendingCount ?? 0) > 0
                  ? "Send or discard this event's updates first"
                  : "Remove this event from this device only; download it again later"
              }
              title="Remove downloaded event"
            />
          </Section>
        </View>
      </ScrollView>

      {/* Nested inside the sheet's Modal — iOS presents one sibling Modal at
          a time, so a Dialog outside would never appear. */}
      <Dialog
        actions={[
          {
            label: "Remove download",
            onPress: removeEventData,
            variant: "destructive",
          },
          {
            label: "Cancel",
            onPress: () => setConfirmRemove(false),
            variant: "secondary",
          },
        ]}
        message="This removes downloaded attendees for this event from this device. The event and attendees stay in Runsheet for everyone else."
        onDismiss={() => setConfirmRemove(false)}
        title="Remove downloaded event?"
        visible={confirmRemove}
      />
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  body: { paddingBottom: 16, paddingHorizontal: 16, paddingTop: 8 },
});
