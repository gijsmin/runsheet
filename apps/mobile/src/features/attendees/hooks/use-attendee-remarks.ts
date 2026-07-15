import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";
import { getDb } from "@/db/client";
import { useLocalQuery } from "@/db/use-local-query";
import { newLocalId } from "@/lib/ids";
import {
  type OutboxActionScope,
  useAfterOutboxChange,
} from "@/sync/use-after-outbox-change";
import { haptic } from "@/ui/haptics";
import {
  createRemarkLocal,
  listAttendeeRemarks,
  listRelatedAttendees,
  type RelatedAttendeeRowModel,
  type RemarkRowModel,
  updateRemarkLocal,
} from "../repositories/attendee-remark-repository";

export const useAttendeeRemarks = (
  attendeeLocalId: string,
  scope: OutboxActionScope | null,
): readonly RemarkRowModel[] => {
  const scopeKey = scope
    ? `${scope.accountId}:${scope.workspaceId}:${scope.eventId}`
    : null;
  const result = useLocalQuery(
    (db) => ({
      scopeKey,
      rows: scope ? listAttendeeRemarks(db, attendeeLocalId, scope) : [],
    }),
    [attendeeLocalId, scopeKey],
    scope ? [`attendees:${scope.eventId}`, "outbox"] : [],
  );
  return result.data?.scopeKey === scopeKey ? result.data.rows : [];
};

export const useRelatedAttendees = (
  attendeeLocalId: string,
  scope: OutboxActionScope | null,
): readonly RelatedAttendeeRowModel[] => {
  const scopeKey = scope
    ? `${scope.accountId}:${scope.workspaceId}:${scope.eventId}`
    : null;
  const result = useLocalQuery(
    (db) => ({
      scopeKey,
      rows: scope ? listRelatedAttendees(db, attendeeLocalId, scope) : [],
    }),
    [attendeeLocalId, scopeKey],
    scope ? [`attendees:${scope.eventId}`, "outbox"] : [],
  );
  return result.data?.scopeKey === scopeKey ? result.data.rows : [];
};

/**
 * Remark writes: an immediate local transaction plus a durable outbox
 * operation, exactly like every other write on this screen. Editing a remark
 * whose own compose is already in flight is refused until the ack lands —
 * the caller announces that instead of failing silently.
 */
export const useRemarkActions = (target: {
  localId: string;
  syncScope: OutboxActionScope;
}) => {
  const { afterOutboxChange, isCurrentScope } = useAfterOutboxChange(
    target.syncScope,
  );

  const settle = useCallback(
    (announcement: string) => {
      haptic.success();
      AccessibilityInfo.announceForAccessibility(announcement);
      afterOutboxChange();
    },
    [afterOutboxChange],
  );

  const create = useCallback(
    (body: string) => {
      if (!isCurrentScope) return;
      const trimmed = body.trim();
      if (trimmed.length === 0) return;
      createRemarkLocal(getDb(), {
        attendeeLocalId: target.localId,
        remarkLocalId: newLocalId(),
        body: trimmed,
        idempotencyKey: newLocalId(),
      });
      settle("Remark added");
    },
    [target.localId, settle, isCurrentScope],
  );

  const update = useCallback(
    (remarkId: string, body: string) => {
      if (!isCurrentScope) return;
      const trimmed = body.trim();
      if (trimmed.length === 0) return;
      const result = updateRemarkLocal(getDb(), {
        attendeeLocalId: target.localId,
        remarkId,
        body: trimmed,
        idempotencyKey: newLocalId(),
      });
      if (result === "not-editable") {
        AccessibilityInfo.announceForAccessibility(
          "This remark updates after it syncs",
        );
        return;
      }
      settle("Remark updated");
    },
    [target.localId, settle, isCurrentScope],
  );

  return { create, update };
};
