import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { getDb } from "@/db/client";
import { useEventPermissions } from "@/features/events/hooks/use-event-permissions";
import { newLocalId } from "@/lib/ids";
import { parseConflictRecord } from "@/sync/conflict-repository";
import type { OutboxOperationType, OutboxRow } from "@/sync/outbox-types";
import {
  type OutboxActionScope,
  useAfterOutboxChange,
} from "@/sync/use-after-outbox-change";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { Section } from "@/ui/section";
import { AppText } from "@/ui/text";
import { useAttendeeSyncIssues } from "../hooks/use-attendee-sync-issues";
import {
  discardFailedOperation,
  resolveConflictKeepLocal,
  resolveConflictTakeServer,
  retryFailedOperation,
} from "../repositories/attendee-conflict-actions";

type AttendeeSyncIssuesProps = {
  localId: string;
  syncScope: OutboxActionScope;
  onChanged: () => void;
};

// `satisfies` keeps this map total: a new outbox operation type fails the
// build here instead of falling back to a generic label at runtime.
const OPERATION_LABELS = {
  ATTENDEE_CREATE: "New attendee",
  ATTENDEE_UPDATE: "Attendee changes",
  ATTENDEE_RESTORE: "Restore attendee",
  ATTENDEE_APPROVE: "Approval",
  ATTENDEE_DECLINE: "Decline",
  CHECK_IN: "Check-in",
  CHECK_IN_UNDO: "Undo check-in",
  ITEM_ASSIGN: "Added item",
  ITEM_REMOVE: "Removed item",
  ITEM_APPROVE: "Item approval",
  ITEM_DECLINE: "Item decline",
  ITEM_REVOKE: "Item quantity change",
  ITEM_ISSUE: "Item issue",
  ITEM_UNDO_ISSUE: "Undo item issue",
  REMARK_CREATE: "New remark",
  REMARK_UPDATE: "Remark edit",
} satisfies Record<OutboxOperationType, string>;

// The change is already saved on the device — every line here explains why it
// could not be applied *online*, and what the operator can do about it.
const failureCopy = (operation: OutboxRow): string => {
  switch (operation.lastErrorCategory) {
    case "forbidden":
      return "Your access changed, so this update could not be applied. Ask a workspace manager if this seems wrong.";
    case "validation":
      return "This value is no longer valid. Check the attendee details, or discard this update.";
    case "notFound":
      return "This attendee was removed online. Discard this update to clear it from the device.";
    case "conflict":
      return "Someone changed this attendee too. Choose which version to keep.";
    case "unauthenticated":
    case "sessionExpired":
      return "Sign in again, then try this update once more.";
    case "offline":
    case "poorConnection":
    case "timeout":
      return "Runsheet couldn't be reached. The update is safe on this device — try again when connected.";
    case "localDbFailure":
    case "migrationFailure":
      return "Runsheet can't read this saved update. Discard it, then make the change again.";
    default:
      return "Runsheet couldn't apply this update online after several tries. It stays on this device until you retry or discard it.";
  }
};

/** Visible terminal sync problems with explicit recovery actions. */
export const AttendeeSyncIssuesCard = ({
  localId,
  syncScope,
  onChanged,
}: AttendeeSyncIssuesProps) => {
  const permissions = useEventPermissions(syncScope.eventId);
  const { failedOperations, conflict } = useAttendeeSyncIssues(
    localId,
    syncScope,
  );
  const { afterOutboxChange, isCurrentScope } = useAfterOutboxChange(
    syncScope,
    "retry",
  );
  const [discardOperation, setDiscardOperation] = useState<OutboxRow | null>(
    null,
  );
  const [confirmRemoteRemoval, setConfirmRemoteRemoval] = useState(false);

  const parsedConflict = conflict ? parseConflictRecord(conflict) : null;
  const deletedRemotely = (parsedConflict?.fields ?? []).includes(
    "__deleted__",
  );
  // Field-level changed-elsewhere conflicts are owned by the inline
  // "Changed on another device · Review" flow; this card keeps the cases that
  // need heavier language — deletions and records that no longer parse.
  const cardConflict =
    conflict && (parsedConflict === null || deletedRemotely) ? conflict : null;
  if (failedOperations.length === 0 && !cardConflict) return null;

  const mutate = (action: () => void, syncNow = false) => {
    if (!isCurrentScope) return;
    action();
    afterOutboxChange(syncNow);
    onChanged();
  };

  // Keeping local changes on a deletion queues a server restore first.
  const canKeepDeleted = permissions.includes("attendee.restore");
  const discardIsCreate = discardOperation?.type === "ATTENDEE_CREATE";

  const confirmDiscard = () => {
    const operation = discardOperation;
    setDiscardOperation(null);
    if (!operation) return;
    mutate(() => discardFailedOperation(getDb(), operation));
  };

  return (
    <>
      <Section bare title="Needs attention">
        {cardConflict ? (
          <View style={styles.card}>
            <AppText variant="bodyEmphasis">
              {!parsedConflict
                ? "We can't show the saved choices"
                : deletedRemotely
                  ? "This attendee was removed elsewhere"
                  : "This attendee was changed elsewhere"}
            </AppText>
            <AppText
              color="secondaryText"
              style={styles.copy}
              variant="secondaryBody"
            >
              {!parsedConflict
                ? "Your changes are still on this device, but Runsheet can't safely compare them with the latest information. Ask a workspace manager to contact support before removing any downloaded data."
                : deletedRemotely
                  ? canKeepDeleted
                    ? "You changed this attendee on this device after it was removed elsewhere. Restore it with your changes, or remove this copy from the device."
                    : "You changed this attendee on this device after it was removed elsewhere. Remove this copy from the device to continue."
                  : "You and someone else changed the same details. Choose whether to keep your changes or their latest changes."}
            </AppText>
            {parsedConflict ? (
              <View style={styles.actions}>
                {!deletedRemotely ? (
                  <Button
                    accessibilityLabel="Keep my attendee changes and try updating online again"
                    label="Keep my changes"
                    onPress={() => {
                      mutate(
                        () => resolveConflictKeepLocal(getDb(), cardConflict),
                        true,
                      );
                    }}
                    variant="secondary"
                  />
                ) : null}
                {deletedRemotely && canKeepDeleted ? (
                  <Button
                    accessibilityLabel="Restore this attendee and keep the changes made on this device"
                    label="Restore and keep my changes"
                    onPress={() => {
                      mutate(() => {
                        resolveConflictKeepLocal(getDb(), cardConflict, {
                          restoreIdempotencyKey: newLocalId(),
                        });
                      }, true);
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
                    mutate(() =>
                      resolveConflictTakeServer(getDb(), cardConflict),
                    );
                  }}
                  variant="secondary"
                />
              </View>
            ) : null}
          </View>
        ) : null}
        {failedOperations.map((operation) => (
          <View key={operation.id} style={styles.card}>
            <AppText color="destructive" variant="bodyEmphasis">
              {OPERATION_LABELS[operation.type] ?? "Change"} couldn't be updated
              online
            </AppText>
            <AppText
              color="secondaryText"
              style={styles.copy}
              variant="secondaryBody"
            >
              {failureCopy(operation)}
            </AppText>
            <View style={styles.actions}>
              <Button
                label="Try again"
                onPress={() => {
                  mutate(
                    () => retryFailedOperation(getDb(), operation.id),
                    true,
                  );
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
              if (!cardConflict) return;
              mutate(() => resolveConflictTakeServer(getDb(), cardConflict));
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
