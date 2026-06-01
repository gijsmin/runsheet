export type MailProviderKind = "resend" | "capture";

export type MailErrorCode =
  | "PROVIDER_AUTH"
  | "PROVIDER_RATE_LIMIT"
  | "PROVIDER_5XX"
  | "INVALID_RECIPIENT"
  | "MESSAGE_TOO_LARGE"
  | "NETWORK"
  | "UNKNOWN";

export type MailSendError = {
  code: MailErrorCode;
  transient: boolean;
  redactedMessage: string;
  providerStatus?: number;
};

export type MailSendInput = {
  outboxId: string;
  from: string;
  to: string;
  replyTo?: string | undefined;
  subject: string;
  html: string;
  text: string;
};

export type MailSendResult =
  | { ok: true; messageId: string | null }
  | { ok: false; error: MailSendError };

export type MailProvider = {
  readonly kind: MailProviderKind;
  send(input: MailSendInput): Promise<MailSendResult>;
};

/** In-memory inspect surface, exposed only by the capture provider. */
export type CaptureProvider = MailProvider & {
  readonly kind: "capture";
  getCaptured(): ReadonlyArray<
    MailSendInput & { capturedAt: Date; messageId: string }
  >;
  clearCaptured(): void;
};
