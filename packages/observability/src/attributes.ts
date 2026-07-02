import type { AttributeValue } from "@opentelemetry/api";

/** Standard attribute keys shared by backend observability helpers. */
export const OBSERVABILITY_ATTRIBUTES = {
  workspaceId: "workspace.id",
  eventId: "event.id",
  userId: "user.id",
  jobId: "job.id",
  topic: "topic",
  stream: "stream",
  outboxType: "outbox.type",
  correlationId: "correlation.id",
  deploymentEnvironment: "deployment.environment",
  vmRole: "vm.role",
} as const;

export type ObservabilityAttributeKey =
  (typeof OBSERVABILITY_ATTRIBUTES)[keyof typeof OBSERVABILITY_ATTRIBUTES];

export type ObservabilityAttributes = Partial<
  Record<ObservabilityAttributeKey, AttributeValue>
>;

/** Keeps standard observability attributes typed at call sites. */
export const standardAttributes = (
  attributes: ObservabilityAttributes,
): ObservabilityAttributes => attributes;
