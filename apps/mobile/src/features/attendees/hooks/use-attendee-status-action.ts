import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { newLocalId } from "@/lib/ids";
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import { haptic } from "@/ui/haptics";
import {
  type AttendeeDecision,
  setAttendeeStatusLocal,
} from "../repositories/attendee-write-repository";

type StatusTarget = { localId: string; eventId: string; attendeeName: string };

/**
 * Approve/decline: optimistic local flip + idempotent outbox op, with haptic
 * and screen-reader feedback. Double taps are absorbed by the local write
 * itself — a repeat returns "no-change" (already at the target status) and the
 * outbox operation key stays unique.
 */
export const useAttendeeStatusAction = (target: StatusTarget) => {
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const user = state.phase === "authenticated" ? state.user : null;

  return useCallback(
    (decision: AttendeeDecision, options: { includeItems: boolean }) => {
      const result = setAttendeeStatusLocal(getDb(), {
        localId: target.localId,
        decision,
        includeItems: options.includeItems,
        idempotencyKey: newLocalId(),
      });
      if (result !== "applied") return;
      if (decision === "approve") haptic.success();
      else haptic.warning();
      AccessibilityInfo.announceForAccessibility(
        `${decision === "approve" ? "Approved" : "Declined"} ${target.attendeeName}`,
      );
      refreshOutboxCounts(getDb());
      emitInvalidation(`attendees:${target.eventId}`, "outbox");
      if (workspace && user) {
        void runSync(
          {
            accountId: user.id,
            workspaceId: workspace.id,
            workspaceSlug: workspace.slug,
            eventId: target.eventId,
          },
          "outbox-append",
        );
      }
    },
    [target.localId, target.eventId, target.attendeeName, workspace, user],
  );
};
