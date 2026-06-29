import { EventEmitter } from "node:events";
import type { RealtimeEvent } from "./events";
import type {
  RealtimeClient,
  RealtimeEventHandler,
  Subscription,
} from "./types";

/**
 * In-process realtime client for local/test. publish → subscribe works within
 * the SAME process only (an EventEmitter), so it bridges nothing across separate
 * api/worker processes. Deterministic and dependency-free; not durable.
 */
export class LocalRealtimeClient implements RealtimeClient {
  private readonly emitter = new EventEmitter();

  constructor() {
    // SSE can open many concurrent subscriptions; lift the default 10-listener cap.
    this.emitter.setMaxListeners(0);
  }

  publishRealtime(channel: string, event: RealtimeEvent): Promise<void> {
    this.emitter.emit(channel, event);
    return Promise.resolve();
  }

  subscribeRealtime(
    channel: string,
    handler: RealtimeEventHandler,
  ): Promise<Subscription> {
    const listener = (event: RealtimeEvent): void => {
      void handler(event);
    };
    this.emitter.on(channel, listener);
    return Promise.resolve({
      unsubscribe: () => {
        this.emitter.off(channel, listener);
        return Promise.resolve();
      },
    });
  }

  close(): Promise<void> {
    this.emitter.removeAllListeners();
    return Promise.resolve();
  }
}
