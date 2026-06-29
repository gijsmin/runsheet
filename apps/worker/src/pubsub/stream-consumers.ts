import { hostname } from "node:os";
import { logger } from "@runsheet/observability";
import {
  handledChannels,
  type PubSubHandlers,
  streamNameForChannel,
  WORKER_CONSUMER_GROUP,
} from "@runsheet/pubsub";
import {
  createValkeyConnection,
  type StreamConsumer,
  startStreamConsumer,
} from "@runsheet/pubsub/providers/valkey";

export type StreamConsumers = { stop: () => Promise<void> };

// Adapt the app logger to the package's minimal structural logger.
const consumerLogger = {
  info: (obj: Record<string, unknown>) => logger.info(obj),
  warn: (obj: Record<string, unknown>) => logger.warn(obj),
  error: (obj: Record<string, unknown>) => logger.error(obj),
};

/**
 * Starts one Valkey Stream consumer per handled channel, each on its own
 * (blocking) connection, under the shared worker consumer group. The consumer
 * name is `hostname:pid`, so the single-instance worker is one named consumer.
 */
export const startStreamConsumers = (args: {
  valkeyUrl: string;
  handlers: PubSubHandlers;
}): StreamConsumers => {
  const consumerName = `${hostname()}:${process.pid}`;
  const channels = handledChannels();
  const consumers: StreamConsumer[] = channels.map((channel) =>
    startStreamConsumer({
      connection: createValkeyConnection(args.valkeyUrl),
      streamKey: streamNameForChannel(channel),
      group: WORKER_CONSUMER_GROUP,
      consumer: consumerName,
      handlers: args.handlers,
      logger: consumerLogger,
    }),
  );

  logger.info({
    msg: "Worker Valkey stream consumers started",
    streams: channels.map(streamNameForChannel),
    consumer: consumerName,
  });

  return {
    stop: async () => {
      await Promise.all(consumers.map((consumer) => consumer.stop()));
      logger.info({ msg: "Worker Valkey stream consumers stopped" });
    },
  };
};
