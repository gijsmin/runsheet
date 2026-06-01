import { useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import {
  formatStatusLabel,
  type SubscriptionStatus,
} from "@/modules/workspaces/billing/lib/format-status-label";

type Props = {
  status: SubscriptionStatus;
  cancelAtPeriodEnd?: boolean | undefined;
  /** When ACTIVE + cancelAtPeriodEnd, the date the cancellation takes effect. */
  cancelAtDateLabel?: string | null | undefined;
};

const STATUS_BADGE_TONES: Record<SubscriptionStatus, StatusBadgeTone> = {
  ACTIVE: "success",
  CANCELED: "neutral",
  FREE: "neutral",
  INCOMPLETE: "danger",
  PAST_DUE: "danger",
  TRIALING: "purple",
  UNPAID: "danger",
};

const toneFor = (
  status: SubscriptionStatus,
  canceling: boolean,
): StatusBadgeTone => {
  if (canceling) return "warning";
  return STATUS_BADGE_TONES[status] ?? "neutral";
};

export const BillingStatusBadge = ({
  status,
  cancelAtPeriodEnd,
  cancelAtDateLabel,
}: Props) => {
  const t = useTranslation();
  const canceling = status === "ACTIVE" && cancelAtPeriodEnd === true;
  const labelKey = formatStatusLabel({
    status,
    cancelAtPeriodEnd: cancelAtPeriodEnd ?? false,
  });
  const accessibleLabel =
    canceling && cancelAtDateLabel
      ? t(labelKey, { date: cancelAtDateLabel })
      : t(labelKey);

  return (
    <StatusBadge
      label={accessibleLabel}
      tone={toneFor(status, canceling)}
      dot={false}
      aria-label={accessibleLabel}
    />
  );
};
