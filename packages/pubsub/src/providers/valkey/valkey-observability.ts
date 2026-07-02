import {
  counter,
  histogram,
  OBSERVABILITY_ATTRIBUTES,
  standardAttributes,
  withJobSpan,
} from "@runsheet/observability";
import type { PubSubTopicKey } from "../../registry";
import type { ReceivedMessage } from "../../types";

type StreamMetricLabels = {
  stream: string;
  topic?: string;
  "outbox.type"?: "billing" | "email";
};

const jobsProcessed = counter<StreamMetricLabels>(
  "runsheet.worker.jobs.processed",
);
const jobsFailed = counter<StreamMetricLabels>("runsheet.worker.jobs.failed");
const jobsDropped = counter<StreamMetricLabels & { reason: string }>(
  "runsheet.worker.jobs.dropped",
);
const jobDuration = histogram<StreamMetricLabels>(
  "runsheet.worker.job.duration",
  { unit: "ms" },
);
const publishFailures = counter<StreamMetricLabels>(
  "runsheet.valkey.pubsub.publish_failures",
);
const subscriberReconnects = counter(
  "runsheet.valkey.pubsub.subscriber_reconnects",
);

export const observeStreamMessage = async <T extends "handled" | "no_handler">(
  args: {
    streamKey: string;
    message: ReceivedMessage<PubSubTopicKey>;
  },
  fn: () => Promise<T>,
): Promise<T> => {
  const start = Date.now();
  const labels = streamMetricLabels(args.streamKey, args.message.topic);
  try {
    const outcome = await withJobSpan(
      "worker.stream.message",
      standardAttributes({
        [OBSERVABILITY_ATTRIBUTES.stream]: args.streamKey,
        [OBSERVABILITY_ATTRIBUTES.topic]: args.message.topic,
        [OBSERVABILITY_ATTRIBUTES.jobId]: args.message.id,
        ...(args.message.metadata.workspaceId
          ? {
              [OBSERVABILITY_ATTRIBUTES.workspaceId]:
                args.message.metadata.workspaceId,
            }
          : {}),
        ...(args.message.metadata.correlationId
          ? {
              [OBSERVABILITY_ATTRIBUTES.correlationId]:
                args.message.metadata.correlationId,
            }
          : {}),
        ...(labels["outbox.type"]
          ? {
              [OBSERVABILITY_ATTRIBUTES.outboxType]: labels["outbox.type"],
            }
          : {}),
      }),
      fn,
    );
    jobDuration.record(Date.now() - start, labels);
    if (outcome === "handled") {
      jobsProcessed.add(1, labels);
    } else {
      jobsDropped.add(1, { ...labels, reason: "no_handler" });
    }
    return outcome;
  } catch (error) {
    jobDuration.record(Date.now() - start, labels);
    jobsFailed.add(1, labels);
    throw error;
  }
};

export const observeStreamDrop = (args: {
  streamKey: string;
  topic?: string;
  reason: string;
}): void => {
  jobsDropped.add(1, {
    ...streamMetricLabels(args.streamKey, args.topic),
    reason: args.reason,
  });
};

export const recordPublishFailure = (args: {
  topic: PubSubTopicKey;
  streamKey: string;
}): void => {
  publishFailures.add(1, streamMetricLabels(args.streamKey, args.topic));
};

export const recordSubscriberReconnect = (): void => {
  subscriberReconnects.add(1);
};

const streamMetricLabels = (
  stream: string,
  topic?: string,
): StreamMetricLabels => {
  const labels: StreamMetricLabels = { stream };
  if (topic) labels.topic = topic;
  const outboxType = outboxTypeForTopic(topic);
  if (outboxType) labels["outbox.type"] = outboxType;
  return labels;
};

const outboxTypeForTopic = (
  topic: string | undefined,
): "billing" | "email" | undefined => {
  switch (topic) {
    case "billingActionRequested":
    case "billing.action.requested.v1":
      return "billing";
    case "emailSendRequested":
    case "email.send.requested.v1":
      return "email";
    default:
      return undefined;
  }
};
