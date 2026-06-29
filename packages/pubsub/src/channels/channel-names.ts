/**
 * Realtime Pub/Sub channel names (ephemeral fan-out for SSE), distinct from the
 * durable stream keys in `streams/`. The workspace is the security boundary: a
 * subscriber must be an authorized member of the workspace, and every realtime
 * event for that workspace rides its one channel (the payload carries `eventId`
 * etc. so clients can filter). Channel names never leak outside `@runsheet/pubsub`.
 */
export const RUNSHEET_REALTIME_PREFIX = "runsheet:rt";

/** Channel for a workspace's realtime events, e.g. `runsheet:rt:workspace:<uuid>`. */
export const workspaceRealtimeChannel = (workspaceId: string): string =>
  `${RUNSHEET_REALTIME_PREFIX}:workspace:${workspaceId}`;
