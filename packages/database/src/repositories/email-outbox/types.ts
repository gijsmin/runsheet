import type {
  EmailOutbox,
  EmailOutboxMetadata,
} from "../../schema/email-outbox";

export type InsertQueuedInput = {
  templateKey: string;
  templateVersion: number;
  recipientEmail: string;
  recipientHash: string;
  fromAddress: string;
  replyTo?: string | null;
  subject: string;
  html: string;
  text: string;
  maxAttempts?: number;
  nextAttemptAt?: Date;
  dedupeKey?: string | null;
  metadata?: EmailOutboxMetadata | null;
};

export type InsertQueuedResult = {
  row: EmailOutbox;
  deduped: boolean;
};

export type ClaimResult = EmailOutbox;

export type ClaimByIdOptions = {
  staleProcessingCutoff?: Date;
};

export type MarkSentInput = {
  id: string;
  workerId: string;
  provider: NonNullable<EmailOutbox["provider"]>;
  providerMessageId: string | null;
  sentAt: Date;
  bodyPurgeAt: Date;
};

export type ScheduleRetryInput = {
  id: string;
  workerId: string;
  attempts: number;
  nextAttemptAt: Date;
  errorCode: string;
  errorMessageRedacted: string;
};

export type MarkFailedInput = {
  id: string;
  workerId: string;
  failedAt: Date;
  errorCode: string;
  errorMessageRedacted: string;
  bodyPurgeAt: Date;
};
