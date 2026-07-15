import { useCallback, useRef } from "react";
import { AccessibilityInfo } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { devLog } from "@/lib/dev-log";
import { newLocalId } from "@/lib/ids";
import {
  type OutboxActionScope,
  useAfterOutboxChange,
} from "@/sync/use-after-outbox-change";
import { haptic } from "@/ui/haptics";
import {
  checkInLocal,
  undoCheckInLocal,
} from "../repositories/attendee-write-repository";

type CheckInTarget = {
  localId: string;
  attendeeName: string;
  syncScope: OutboxActionScope | null;
};

/**
 * Check-in/undo actions: immediate local transaction, durable queue, haptic
 * + screen-reader feedback, and a busy guard against double taps (the outbox
 * operation key is the durable second layer).
 */
export const useCheckInAction = (target: CheckInTarget) => {
  const { state } = useAuth();
  const busyRef = useRef(false);
  const { afterOutboxChange, isCurrentScope } = useAfterOutboxChange(
    target.syncScope,
  );

  const user = state.phase === "authenticated" ? state.user : null;
  const byName = user
    ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email
    : null;

  const checkIn = useCallback(
    (eventDateId: string | null) => {
      if (!isCurrentScope || busyRef.current) return;
      busyRef.current = true;
      try {
        const result = checkInLocal(getDb(), {
          localId: target.localId,
          eventDateId,
          checkInLocalId: newLocalId(),
          idempotencyKey: newLocalId(),
          checkedInByName: byName,
        });
        if (result === "applied") {
          haptic.success();
          AccessibilityInfo.announceForAccessibility(
            `Checked in ${target.attendeeName}`,
          );
          afterOutboxChange();
        } else {
          devLog("checkin.skipped", { result });
        }
      } finally {
        busyRef.current = false;
      }
    },
    [
      target.localId,
      target.attendeeName,
      byName,
      afterOutboxChange,
      isCurrentScope,
    ],
  );

  const undo = useCallback(
    (eventDateId: string | null) => {
      if (!isCurrentScope || busyRef.current) return;
      busyRef.current = true;
      try {
        const result = undoCheckInLocal(getDb(), {
          localId: target.localId,
          eventDateId,
          idempotencyKey: newLocalId(),
        });
        if (result === "queued" || result === "cancelled-unsent") {
          haptic.impact();
          AccessibilityInfo.announceForAccessibility(
            `Undid check-in for ${target.attendeeName}`,
          );
          afterOutboxChange(result === "queued");
        }
      } finally {
        busyRef.current = false;
      }
    },
    [target.localId, target.attendeeName, afterOutboxChange, isCurrentScope],
  );

  return { checkIn, undo };
};
