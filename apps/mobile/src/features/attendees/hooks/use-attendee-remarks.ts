import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { useLocalQuery } from "@/db/use-local-query";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { newLocalId } from "@/lib/ids";
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import { haptic } from "@/ui/haptics";
import {
  listAttendeeRemarks,
  listRelatedAttendees,
  type RelatedAttendeeRowModel,
  type RemarkRowModel,
  createRemarkLocal,
  updateRemarkLocal,
} from "../repositories/attendee-remark-repository";

export const useAttendeeRemarks = (
  attendeeLocalId: string,
  eventId: string | null,
): readonly RemarkRowModel[] => {
  const result = useLocalQuery(
    (db) => listAttendeeRemarks(db, attendeeLocalId),
    [attendeeLocalId],
    eventId ? [`attendees:${eventId}`, "outbox"] : [],
  );
  return result.data ?? [];
};

export const useRelatedAttendees = (
  attendeeLocalId: string,
  eventId: string | null,
): readonly RelatedAttendeeRowModel[] => {
  const result = useLocalQuery(
    (db) => listRelatedAttendees(db, attendeeLocalId),
    [attendeeLocalId],
    eventId ? [`attendees:${eventId}`, "outbox"] : [],
  );
  return result.data ?? [];
};

/**
 * Remark writes: an immediate local transaction plus a durable outbox
 * operation, exactly like every other write on this screen. Editing a remark
 * whose own compose is already in flight is refused until the ack lands —
 * the caller announces that instead of failing silently.
 */
export const useRemarkActions = (target: {
  localId: string;
  eventId: string;
}) => {
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const user = state.phase === "authenticated" ? state.user : null;

  const settle = useCallback(
    (announcement: string) => {
      haptic.success();
      AccessibilityInfo.announceForAccessibility(announcement);
      refreshOutboxCounts(getDb());
      emitInvalidation(`attendees:${target.eventId}`, "outbox");
      if (!workspace || !user) return;
      void runSync(
        {
          accountId: user.id,
          workspaceId: workspace.id,
          workspaceSlug: workspace.slug,
          eventId: target.eventId,
        },
        "outbox-append",
      );
    },
    [target.eventId, workspace, user],
  );

  const create = useCallback(
    (body: string) => {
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
    [target.localId, settle],
  );

  const update = useCallback(
    (remarkId: string, body: string) => {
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
    [target.localId, settle],
  );

  return { create, update };
};
