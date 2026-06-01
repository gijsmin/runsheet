export const emailOutboxStatusValues = [
  "queued",
  "processing",
  "sent",
  "failed",
  "cancelled",
] as const;
export type EmailOutboxStatus = (typeof emailOutboxStatusValues)[number];

export const emailProviderValues = ["resend", "capture"] as const;
export type EmailProvider = (typeof emailProviderValues)[number];
