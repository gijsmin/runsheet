import type { Repositories } from "@runsheet/database";
import {
  logger,
  OBSERVABILITY_ATTRIBUTES,
  observableGauge,
} from "@runsheet/observability";
import {
  handledChannels,
  streamNameForChannel,
  WORKER_CONSUMER_GROUP,
} from "@runsheet/pubsub";
import {
  createValkeyConnection,
  readStreamStats,
} from "@runsheet/pubsub/providers/valkey";

type OutboxSnapshot = {
  type: "billing" | "email";
  backlog: number;
  oldestQueuedAgeMs: number;
};

type StreamSnapshot = {
  stream: string;
  length: number;
  pending: number;
  oldestPendingAgeMs: number;
};

type WorkerMetricsSnapshot = {
  outboxes: OutboxSnapshot[];
  streams: StreamSnapshot[];
};

export type WorkerMetricsHandle = {
  stop: () => Promise<void>;
};

type WorkerMetricsOptions = {
  repos: Pick<Repositories, "billingActionOutbox" | "emailOutbox">;
  valkeyUrl: string | null;
  pollIntervalMs?: number;
  streamKeys?: string[];
  now?: () => number;
  createConnection?: (url: string) => ValkeyMetricsConnection;
};

type ValkeyMetricsConnection = Parameters<typeof readStreamStats>[0] & {
  quit: () => Promise<unknown>;
};

const DEFAULT_POLL_INTERVAL_MS = 60_000;
const OUTBOX_HEALTH_FAILED_WINDOW_MS = 24 * 60 * 60 * 1000;

let snapshot: WorkerMetricsSnapshot = {
  outboxes: [],
  streams: [],
};

observableGauge(
  "runsheet.worker.heartbeat",
  (observer) => {
    observer.observe(1);
  },
  { description: "Worker process heartbeat." },
);

observableGauge(
  "runsheet.worker.outbox.backlog",
  (observer) => {
    for (const outbox of snapshot.outboxes) {
      observer.observe(outbox.backlog, {
        [OBSERVABILITY_ATTRIBUTES.outboxType]: outbox.type,
      });
    }
  },
  { description: "Queued plus processing outbox rows." },
);

observableGauge(
  "runsheet.worker.outbox.oldest_queued_age",
  (observer) => {
    for (const outbox of snapshot.outboxes) {
      observer.observe(outbox.oldestQueuedAgeMs, {
        [OBSERVABILITY_ATTRIBUTES.outboxType]: outbox.type,
      });
    }
  },
  { description: "Oldest queued/pending outbox age.", unit: "ms" },
);

observableGauge(
  "runsheet.valkey.stream.length",
  (observer) => {
    for (const stream of snapshot.streams) {
      observer.observe(stream.length, {
        [OBSERVABILITY_ATTRIBUTES.stream]: stream.stream,
      });
    }
  },
  { description: "Valkey stream length." },
);

observableGauge(
  "runsheet.valkey.stream.pending",
  (observer) => {
    for (const stream of snapshot.streams) {
      observer.observe(stream.pending, {
        [OBSERVABILITY_ATTRIBUTES.stream]: stream.stream,
      });
    }
  },
  { description: "Valkey stream consumer-group pending entries." },
);

observableGauge(
  "runsheet.valkey.stream.oldest_pending_age",
  (observer) => {
    for (const stream of snapshot.streams) {
      observer.observe(stream.oldestPendingAgeMs, {
        [OBSERVABILITY_ATTRIBUTES.stream]: stream.stream,
      });
    }
  },
  { description: "Oldest Valkey pending message age.", unit: "ms" },
);

export const startWorkerMetrics = (
  options: WorkerMetricsOptions,
): WorkerMetricsHandle => {
  const connection =
    options.valkeyUrl === null
      ? null
      : (options.createConnection ?? createValkeyConnection)(options.valkeyUrl);
  const streamKeys =
    options.streamKeys ?? handledChannels().map(streamNameForChannel);
  let stopped = false;

  const poll = async (): Promise<void> => {
    if (stopped) return;
    try {
      snapshot = await readSnapshot(options, connection, streamKeys);
    } catch (err) {
      logger.warn({ err, msg: "worker.metrics.poll_failed" });
    }
  };

  void poll();
  const timer = setInterval(() => {
    void poll();
  }, options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS);

  return {
    stop: async () => {
      stopped = true;
      clearInterval(timer);
      if (connection) await connection.quit();
    },
  };
};

const readSnapshot = async (
  options: WorkerMetricsOptions,
  connection: ValkeyMetricsConnection | null,
  streamKeys: string[],
): Promise<WorkerMetricsSnapshot> => {
  const failedSince = new Date(
    (options.now?.() ?? Date.now()) - OUTBOX_HEALTH_FAILED_WINDOW_MS,
  );
  const [email, billing] = await Promise.all([
    options.repos.emailOutbox.health(failedSince),
    options.repos.billingActionOutbox.health(failedSince),
  ]);
  const streams =
    connection === null
      ? []
      : await Promise.all(
          streamKeys.map(async (stream) => {
            const readOptions = options.now ? { now: options.now } : {};
            const stats = await readStreamStats(
              connection,
              stream,
              WORKER_CONSUMER_GROUP,
              readOptions,
            );
            return {
              stream,
              length: stats.length,
              pending: stats.pending,
              oldestPendingAgeMs: stats.oldestPendingAgeMs ?? 0,
            };
          }),
        );

  return {
    outboxes: [
      {
        type: "email",
        backlog: email.queuedCount + email.processingCount,
        oldestQueuedAgeMs: email.oldestQueuedAgeMs ?? 0,
      },
      {
        type: "billing",
        backlog: billing.pendingCount + billing.processingCount,
        oldestQueuedAgeMs: billing.oldestPendingAgeMs ?? 0,
      },
    ],
    streams,
  };
};
