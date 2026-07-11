import * as Haptics from "expo-haptics";
import { useCallback, useRef } from "react";
import { AccessibilityInfo } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { devLog } from "@/lib/dev-log";
import { newLocalId } from "@/lib/ids";
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import {
  checkInLocal,
  undoCheckInLocal,
} from "../repositories/attendee-write-repository";

type CheckInTarget = {
  localId: string;
  eventId: string;
  attendeeName: string;
};

/**
 * Check-in/undo actions: immediate local transaction, durable queue, haptic
 * + screen-reader feedback, and a busy guard against double taps (the outbox
 * operation key is the durable second layer).
 */
export const useCheckInAction = (target: CheckInTarget) => {
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const busyRef = useRef(false);

  const user = state.phase === "authenticated" ? state.user : null;
  const byName = user
    ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email
    : null;

  const kickPush = useCallback(() => {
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
  }, [workspace, user, target.eventId]);

  const checkIn = useCallback(
    (eventDateId: string | null) => {
      if (busyRef.current) return;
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
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
          AccessibilityInfo.announceForAccessibility(
            `Checked in ${target.attendeeName}`,
          );
          refreshOutboxCounts(getDb());
          emitInvalidation(`attendees:${target.eventId}`, "outbox");
          kickPush();
        } else {
          devLog("checkin.skipped", { result });
        }
      } finally {
        busyRef.current = false;
      }
    },
    [target.localId, target.eventId, target.attendeeName, byName, kickPush],
  );

  const undo = useCallback(
    (eventDateId: string | null) => {
      if (busyRef.current) return;
      busyRef.current = true;
      try {
        const result = undoCheckInLocal(getDb(), {
          localId: target.localId,
          eventDateId,
          idempotencyKey: newLocalId(),
        });
        if (result === "queued" || result === "cancelled-unsent") {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          AccessibilityInfo.announceForAccessibility(
            `Undid check-in for ${target.attendeeName}`,
          );
          refreshOutboxCounts(getDb());
          emitInvalidation(`attendees:${target.eventId}`, "outbox");
          if (result === "queued") kickPush();
        }
      } finally {
        busyRef.current = false;
      }
    },
    [target.localId, target.eventId, target.attendeeName, kickPush],
  );

  return { checkIn, undo };
};
