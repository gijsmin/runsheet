export type EmailWorkerConfig = {
  outboxBodyEncryptionKey: string;
  workerPollIntervalMs: number;
  workerConcurrency: number;
  workerLeaseSeconds: number;
  backoffBaseMs: number;
  backoffMaxMs: number;
  failedBodyRetentionMs: number;
  cancelledBodyRetentionMs: number;
  staleQueuedDays: number;
};
