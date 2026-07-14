import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { useEventPermissions } from "@/features/events/hooks/use-event-permissions";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { newLocalId } from "@/lib/ids";
import { parseConflictRecord } from "@/sync/conflict-repository";
import type { OutboxRow } from "@/sync/outbox-types";
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { Section } from "@/ui/section";
import { useAttendeeSyncIssues } from "../hooks/use-attendee-sync-issues";
import {
  discardFailedOperation,
  resolveConflictKeepLocal,
  resolveConflictTakeServer,
  retryFailedOperation,
} from "../repositories/attendee-conflict-actions";

type AttendeeSyncIssuesProps = {
  localId: string;
  eventId: string;
  onChanged: () => void;
};

const OPERATION_LABELS: Record<string, string> = {
  ATTENDEE_CREATE: "New attendee",
  ATTENDEE_UPDATE: "Attendee changes",
  ATTENDEE_RESTORE: "Restore attendee",
  ATTENDEE_APPROVE: "Approval",
  ATTENDEE_DECLINE: "Decline",
  CHECK_IN: "Check-in",
  CHECK_IN_UNDO: "Undo check-in",
};

const failureCopy = (operation: OutboxRow): string => {
  switch (operation.lastErrorCategory) {
    case "forbidden":
      return "You no longer have permission to save this change. Ask a workspace manager if this seems wrong.";
    case "validation":
      return "Some information is no longer accepted. Check the attendee details, or discard this change.";
    case "conflict":
      return "Someone changed this attendee too. Choose which changes to keep.";
    case "unauthenticated":
    case "sessionExpired":
      return "Sign in again, then try saving this change.";
    case "offline":
    case "poorConnection":
    case "timeout":
      return "Runsheet couldn't save this change online. Your work is still on this device; try again when connected.";
    case "localDbFailure":
    case "migrationFailure":
      return "Runsheet can't read this saved change. Discard it, then make the change again.";
    default:
      return "Runsheet couldn't save this change safely. Your work is still on this device.";
  }
};

/** Visible terminal sync problems with explicit recovery actions. */
export const AttendeeSyncIssuesCard = ({
  localId,
  eventId,
  onChanged,
}: AttendeeSyncIssuesProps) => {
  const { theme } = useTheme();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const permissions = useEventPermissions(eventId);
  const { failedOperations, conflict } = useAttendeeSyncIssues(
    localId,
    eventId,
  );
  const [discardOperation, setDiscardOperation] = useState<OutboxRow | null>(
    null,
  );
  const [confirmRemoteRemoval, setConfirmRemoteRemoval] = useState(false);

  if (failedOperations.length === 0 && !conflict) return null;

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const afterAction = (syncNow = false) => {
    refreshOutboxCounts(getDb());
    emitInvalidation(`attendees:${eventId}`, "outbox");
    onChanged();
    if (syncNow && accountId && workspace) {
      void runSync(
        {
          accountId,
          workspaceId: workspace.id,
          workspaceSlug: workspace.slug,
          eventId,
        },
        "retry",
      );
    }
  };

  const parsedConflict = conflict ? parseConflictRecord(conflict) : null;
  const conflictFields = parsedConflict?.fields ?? [];
  const deletedRemotely = conflictFields.includes("__deleted__");
  // Keeping local changes on a deletion queues a server restore first.
  const canKeepDeleted = permissions.includes("attendee.restore");
  const discardIsCreate = discardOperation?.type === "ATTENDEE_CREATE";

  const confirmDiscard = () => {
    const operation = discardOperation;
    setDiscardOperation(null);
    if (!operation) return;
    discardFailedOperation(getDb(), operation);
    afterAction();
  };

  return (
    <>
      <Section title="Changes that need attention">
        {conflict ? (
          <View style={styles.card}>
            <Text
              style={{
                color: theme.colors.text,
                fontSize: theme.fontSize.body,
                fontWeight: "600",
              }}
            >
              {!parsedConflict
                ? "We can't show the saved choices"
                : deletedRemotely
                  ? "This attendee was removed elsewhere"
                  : "This attendee was changed elsewhere"}
            </Text>
            <Text style={[styles.copy, { color: theme.colors.secondaryText }]}>
              {!parsedConflict
                ? "Your changes are still on this device, but Runsheet can't safely compare them with the latest information. Ask a workspace manager to contact support before removing any downloaded data."
                : deletedRemotely
                  ? canKeepDeleted
                    ? "You changed this attendee on this device after it was removed elsewhere. Restore it with your changes, or remove this copy from the device."
                    : "You changed this attendee on this device after it was removed elsewhere. Remove this copy from the device to continue."
                  : "You and someone else changed the same details. Choose whether to keep your changes or their latest changes."}
            </Text>
            {parsedConflict ? (
              <View style={styles.actions}>
                {!deletedRemotely ? (
                  <Button
                    accessibilityLabel="Keep my attendee changes and try saving again"
                    label="Keep my changes"
                    onPress={() => {
                      resolveConflictKeepLocal(getDb(), conflict);
                      afterAction(true);
                    }}
                    variant="secondary"
                  />
                ) : null}
                {deletedRemotely && canKeepDeleted ? (
                  <Button
                    accessibilityLabel="Restore this attendee and keep the changes made on this device"
                    label="Restore and keep my changes"
                    onPress={() => {
                      resolveConflictKeepLocal(getDb(), conflict, {
                        restoreIdempotencyKey: newLocalId(),
                      });
                      afterAction(true);
                    }}
                    variant="secondary"
                  />
                ) : null}
                <Button
                  accessibilityLabel={
                    deletedRemotely
                      ? "Remove this attendee and discard changes made on this device"
                      : "Use the latest attendee changes from Runsheet"
                  }
                  label={
                    deletedRemotely
                      ? "Remove from this device"
                      : "Use latest changes"
                  }
                  onPress={() => {
                    if (deletedRemotely) {
                      setConfirmRemoteRemoval(true);
                      return;
                    }
                    resolveConflictTakeServer(getDb(), conflict);
                    afterAction();
                  }}
                  variant="secondary"
                />
              </View>
            ) : null}
          </View>
        ) : null}
        {failedOperations.map((operation) => (
          <View key={operation.id} style={styles.card}>
            <Text
              style={{
                color: theme.colors.destructive,
                fontSize: theme.fontSize.body,
                fontWeight: "600",
              }}
            >
              {OPERATION_LABELS[operation.type] ?? "Change"} couldn't be saved
            </Text>
            <Text style={[styles.copy, { color: theme.colors.secondaryText }]}>
              {failureCopy(operation)}
            </Text>
            <View style={styles.actions}>
              <Button
                label="Try again"
                onPress={() => {
                  retryFailedOperation(getDb(), operation.id);
                  afterAction(true);
                }}
                variant="secondary"
              />
              <Button
                label={
                  operation.type === "ATTENDEE_CREATE"
                    ? "Remove attendee"
                    : "Discard this change"
                }
                onPress={() => setDiscardOperation(operation)}
                variant="destructive"
              />
            </View>
          </View>
        ))}
      </Section>

      <Dialog
        actions={[
          {
            label: discardIsCreate ? "Remove attendee" : "Discard change",
            onPress: confirmDiscard,
            variant: "destructive",
          },
          {
            label: "Cancel",
            onPress: () => setDiscardOperation(null),
            variant: "secondary",
          },
        ]}
        message={
          discardIsCreate
            ? "This removes this attendee and its unsaved details from this device. Information already saved online is not removed."
            : "This returns the affected details to how they were before this change. Other saved changes are kept."
        }
        onDismiss={() => setDiscardOperation(null)}
        title={
          discardIsCreate ? "Remove this attendee?" : "Discard this change?"
        }
        visible={discardOperation !== null}
      />

      <Dialog
        actions={[
          {
            label: "Remove from this device",
            onPress: () => {
              setConfirmRemoteRemoval(false);
              if (!conflict) return;
              resolveConflictTakeServer(getDb(), conflict);
              afterAction();
            },
            variant: "destructive",
          },
          {
            label: "Cancel",
            onPress: () => setConfirmRemoteRemoval(false),
            variant: "secondary",
          },
        ]}
        message="This attendee was already removed by someone else. Continuing also discards the changes made on this device."
        onDismiss={() => setConfirmRemoteRemoval(false)}
        title="Remove this attendee from the device?"
        visible={confirmRemoteRemoval}
      />
    </>
  );
};

const styles = StyleSheet.create({
  actions: { gap: 8, marginTop: 12 },
  card: { padding: 16 },
  copy: { marginTop: 4 },
});
