import type { EmailOutboxMetadata } from "@runsheet/database";
import type { EmailInput } from "@runsheet/email/types";

export type EnqueueEmailInput = {
  input: EmailInput;
  recipientUserId?: string;
  metadata?: EmailOutboxMetadata;
  dedupeKey?: string | null;
};

type QueuedEmailResult = {
  status: "queued";
  id: string;
  deduped: boolean;
};

type SkippedEmailResult = {
  status: "skipped";
  reason: "preference_disabled";
};

export type EnqueueEmailResult = QueuedEmailResult | SkippedEmailResult;
