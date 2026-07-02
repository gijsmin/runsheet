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
