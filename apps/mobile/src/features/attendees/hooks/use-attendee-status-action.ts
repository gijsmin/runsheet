import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";
import { getDb } from "@/db/client";
import { newLocalId } from "@/lib/ids";
import {
  type OutboxActionScope,
  useAfterOutboxChange,
} from "@/sync/use-after-outbox-change";
import { haptic } from "@/ui/haptics";
import {
  type AttendeeDecision,
  setAttendeeStatusLocal,
} from "../repositories/attendee-write-repository";

type StatusTarget = {
  localId: string;
  attendeeName: string;
  syncScope: OutboxActionScope | null;
};

/**
 * Approve/decline: optimistic local flip + idempotent outbox op, with haptic
 * and screen-reader feedback. Double taps are absorbed by the local write
 * itself — a repeat returns "no-change" (already at the target status) and the
 * outbox operation key stays unique.
 */
export const useAttendeeStatusAction = (target: StatusTarget) => {
  const { afterOutboxChange, isCurrentScope } = useAfterOutboxChange(
    target.syncScope,
  );

  return useCallback(
    (decision: AttendeeDecision, options: { includeItems: boolean }) => {
      if (!isCurrentScope) return;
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
      afterOutboxChange();
    },
    [target.localId, target.attendeeName, afterOutboxChange, isCurrentScope],
  );
};
