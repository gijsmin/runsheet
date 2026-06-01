import type { TranslationKey } from "@runsheet/i18n";

export type SubscriptionStatus =
  | "FREE"
  | "TRIALING"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELED"
  | "UNPAID"
  | "INCOMPLETE";

type Input = {
  status: SubscriptionStatus;
  cancelAtPeriodEnd?: boolean | undefined;
};

const STATUS_KEYS: Record<SubscriptionStatus, TranslationKey> = {
  FREE: "billing.status.free",
  TRIALING: "billing.status.trialing",
  ACTIVE: "billing.status.active",
  PAST_DUE: "billing.status.pastDue",
  CANCELED: "billing.status.canceled",
  UNPAID: "billing.status.unpaid",
  INCOMPLETE: "billing.status.incomplete",
};

export const formatStatusLabel = ({
  status,
  cancelAtPeriodEnd,
}: Input): TranslationKey => {
  if (status === "ACTIVE" && cancelAtPeriodEnd === true) {
    return "billing.status.canceling";
  }
  return STATUS_KEYS[status];
};
