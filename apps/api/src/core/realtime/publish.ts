import { logger } from "@runsheet/observability";
import {
  buildRealtimeEvent,
  type RealtimeClient,
  type RealtimeEventInput,
  workspaceRealtimeChannel,
} from "@runsheet/pubsub";

/**
 * Best-effort realtime publish to the event's workspace channel. Fire-and-forget:
 * it never awaits, never throws, and never blocks the mutation that triggered it —
 * realtime is an ephemeral notification, not a durable record. Call it AFTER the
 * state change has committed.
 */
export const publishWorkspaceRealtime = (
  realtime: RealtimeClient,
  input: RealtimeEventInput,
): void => {
  const event = buildRealtimeEvent(input);
  realtime
    .publishRealtime(workspaceRealtimeChannel(input.workspaceId), event)
    .catch((error: unknown) => {
      logger.warn({
        err: error,
        msg: "realtime.publish_failed",
        type: input.type,
        workspaceId: input.workspaceId,
      });
    });
};
