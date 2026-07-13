import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { parseConflictRecord } from "@/sync/conflict-repository";
import type { OutboxRow } from "@/sync/outbox-types";
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetButton } from "@/ui/runsheet-button";
import { RunsheetSection } from "@/ui/runsheet-section";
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
  ATTENDEE_CREATE: "Creation",
  ATTENDEE_UPDATE: "Edit",
  CHECK_IN: "Check-in",
  CHECK_IN_UNDO: "Check-in undo",
};

const failureCopy = (operation: OutboxRow): string => {
  switch (operation.lastErrorCategory) {
    case "forbidden":
      return "Your access changed, so the server rejected this action.";
    case "validation":
      return "This change is no longer valid. Review it or discard it.";
    case "conflict":
      return "The attendee changed elsewhere and needs review.";
    case "unauthenticated":
      return "Your session needs to be restored before this can sync.";
    case "offline":
    case "timeout":
      return "The server could not be reached. Try again when connected.";
    default:
      return "The server could not apply this change safely.";
  }
};

/** Visible terminal sync problems with explicit recovery actions. */
export const AttendeeSyncIssuesCard = ({
  localId,
  eventId,
  onChanged,
}: AttendeeSyncIssuesProps) => {
  const { theme } = useTheme();
  const router = useRouter();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { failedOperations, conflict } = useAttendeeSyncIssues(
    localId,
    eventId,
  );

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

  return (
    <RunsheetSection title="Sync issues">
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
              ? "Conflict data unavailable"
              : deletedRemotely
                ? "Removed on the server"
                : "Changed on the server"}
          </Text>
          <Text style={[styles.copy, { color: theme.colors.secondaryText }]}>
            {!parsedConflict
              ? "The saved recovery snapshot is damaged. Remove and re-download this event from Sync settings."
              : deletedRemotely
                ? "Server deletion is authoritative. Discard the local edit to remove this attendee from the device."
                : "This attendee was changed elsewhere while you had local edits. Choose which version to keep."}
          </Text>
          <View style={styles.actions}>
            {!parsedConflict ? (
              <RunsheetButton
                label="Open sync settings"
                onPress={() => router.push("/account/sync")}
                variant="secondary"
              />
            ) : !deletedRemotely ? (
              <RunsheetButton
                accessibilityLabel="Keep my local attendee changes and retry sync"
                label="Keep my version"
                onPress={() => {
                  resolveConflictKeepLocal(getDb(), conflict);
                  afterAction(true);
                }}
                variant="secondary"
              />
            ) : null}
            {parsedConflict ? (
              <RunsheetButton
                accessibilityLabel={
                  deletedRemotely
                    ? "Discard local edit and accept server deletion"
                    : "Use server values for conflicting attendee fields"
                }
                label={
                  deletedRemotely ? "Discard local edit" : "Use server version"
                }
                onPress={() => {
                  resolveConflictTakeServer(getDb(), conflict);
                  afterAction();
                }}
                variant="secondary"
              />
            ) : null}
          </View>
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
            {OPERATION_LABELS[operation.type] ?? operation.type} failed
          </Text>
          <Text style={[styles.copy, { color: theme.colors.secondaryText }]}>
            {failureCopy(operation)}
          </Text>
          <View style={styles.actions}>
            <RunsheetButton
              label="Retry"
              onPress={() => {
                retryFailedOperation(getDb(), operation.id);
                afterAction(true);
              }}
              variant="secondary"
            />
            <RunsheetButton
              label={
                operation.type === "ATTENDEE_CREATE"
                  ? "Discard attendee"
                  : "Discard change"
              }
              onPress={() => {
                discardFailedOperation(getDb(), operation);
                afterAction();
              }}
              variant="destructive"
            />
          </View>
        </View>
      ))}
    </RunsheetSection>
  );
};

const styles = StyleSheet.create({
  actions: { gap: 8, marginTop: 12 },
  card: { padding: 16 },
  copy: { marginTop: 4 },
});
