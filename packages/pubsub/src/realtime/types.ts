import type { RealtimeEvent } from "./events";

/** Returned by `subscribeRealtime`; call to stop receiving and release resources. */
export type Subscription = {
  unsubscribe: () => Promise<void>;
};

export type RealtimeEventHandler = (
  event: RealtimeEvent,
) => void | Promise<void>;

/**
 * Ephemeral realtime fan-out (Valkey Pub/Sub in deployed envs; in-process for
 * local/test). NOT durable — a message is lost if no subscriber is connected.
 * Use Streams for anything a worker must eventually process.
 */
export type RealtimeClient = {
  publishRealtime: (channel: string, event: RealtimeEvent) => Promise<void>;
  subscribeRealtime: (
    channel: string,
    handler: RealtimeEventHandler,
  ) => Promise<Subscription>;
  close: () => Promise<void>;
};
