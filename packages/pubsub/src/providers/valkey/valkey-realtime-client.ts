import type { Redis } from "ioredis";
import { type RealtimeEvent, realtimeEventSchema } from "../../realtime/events";
import type {
  RealtimeClient,
  RealtimeEventHandler,
  Subscription,
} from "../../realtime/types";
import type { ValkeyLogger } from "./types";
import { createValkeyConnection } from "./valkey-connection";
import { recordSubscriberReconnect } from "./valkey-observability";

/**
 * Valkey Pub/Sub realtime client. Uses two connections: one for `PUBLISH` and a
 * dedicated subscriber (a subscribed connection cannot run other commands). One
 * `SUBSCRIBE` per channel multiplexes many handlers; received messages are JSON
 * parsed and validated against the realtime schema before fan-out.
 */
export class ValkeyRealtimeClient implements RealtimeClient {
  private readonly url: string;
  private readonly logger: ValkeyLogger | undefined;
  private readonly publisher: Redis;
  private subscriber: Redis | undefined;
  private readonly handlers = new Map<string, Set<RealtimeEventHandler>>();

  constructor(url: string, logger?: ValkeyLogger) {
    this.url = url;
    this.logger = logger;
    this.publisher = createValkeyConnection(url);
  }

  async publishRealtime(channel: string, event: RealtimeEvent): Promise<void> {
    await this.publisher.publish(channel, JSON.stringify(event));
  }

  async subscribeRealtime(
    channel: string,
    handler: RealtimeEventHandler,
  ): Promise<Subscription> {
    const subscriber = this.ensureSubscriber();
    let set = this.handlers.get(channel);
    if (!set) {
      set = new Set();
      this.handlers.set(channel, set);
      await subscriber.subscribe(channel);
    }
    set.add(handler);

    return {
      unsubscribe: async () => {
        const current = this.handlers.get(channel);
        if (!current) return;
        current.delete(handler);
        if (current.size === 0) {
          this.handlers.delete(channel);
          await subscriber.unsubscribe(channel);
        }
      },
    };
  }

  private ensureSubscriber(): Redis {
    if (this.subscriber) return this.subscriber;
    const subscriber = createValkeyConnection(this.url);
    subscriber.on("reconnecting", () => {
      recordSubscriberReconnect();
    });
    subscriber.on("message", (channel: string, message: string) => {
      const set = this.handlers.get(channel);
      if (!set || set.size === 0) return;
      const event = this.decode(message);
      if (!event) return;
      for (const handler of set) {
        void handler(event);
      }
    });
    this.subscriber = subscriber;
    return subscriber;
  }

  private decode(message: string): RealtimeEvent | null {
    let json: unknown;
    try {
      json = JSON.parse(message);
    } catch (error) {
      this.logger?.warn({ err: error, msg: "valkey.realtime.invalid_json" });
      return null;
    }
    const parsed = realtimeEventSchema.safeParse(json);
    if (!parsed.success) {
      this.logger?.warn({
        msg: "valkey.realtime.invalid_event",
        issues: parsed.error.issues,
      });
      return null;
    }
    return parsed.data;
  }

  async close(): Promise<void> {
    await this.publisher.quit();
    if (this.subscriber) {
      await this.subscriber.quit();
      this.subscriber = undefined;
    }
    this.handlers.clear();
  }
}
