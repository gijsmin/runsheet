import { StyleSheet, Text, View } from "react-native";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { refreshOutboxCounts } from "@/sync/push-runner";
import type { OutboxRow } from "@/sync/outbox-types";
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
  if (operation.lastErrorCategory === "forbidden") {
    return "Your access changed — this action was rejected.";
  }
  return operation.lastErrorMessage ?? "The server rejected this change.";
};

/** Visible terminal sync problems with explicit recovery actions. */
export const AttendeeSyncIssuesCard = ({
  localId,
  eventId,
  onChanged,
}: AttendeeSyncIssuesProps) => {
  const { theme } = useTheme();
  const { failedOperations, conflict } = useAttendeeSyncIssues(
    localId,
    eventId,
  );

  if (failedOperations.length === 0 && !conflict) return null;

  const afterAction = () => {
    refreshOutboxCounts(getDb());
    emitInvalidation(`attendees:${eventId}`, "outbox");
    onChanged();
  };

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
            {JSON.parse(conflict.fieldsJson).includes("__deleted__")
              ? "Removed on the server"
              : "Changed on the server"}
          </Text>
          <Text style={[styles.copy, { color: theme.colors.secondaryText }]}>
            This attendee was changed elsewhere while you had local edits.
            Choose which version to keep.
          </Text>
          <View style={styles.actions}>
            <RunsheetButton
              label="Keep my version"
              onPress={() => {
                resolveConflictKeepLocal(getDb(), conflict);
                afterAction();
              }}
              variant="secondary"
            />
            <RunsheetButton
              label="Use server version"
              onPress={() => {
                resolveConflictTakeServer(getDb(), conflict);
                afterAction();
              }}
              variant="secondary"
            />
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
                afterAction();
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
  actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  card: { padding: 16 },
  copy: { marginTop: 4 },
});
