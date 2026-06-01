import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { TriangleAlertIcon } from "lucide-react";

type Props = {
  /** When backend provides Stripe's next retry timestamp, formatted. */
  nextRetryLabel: string | null;
  onUpdatePaymentMethod: () => void;
  onOpenBillingPortal: () => void;
  updating: boolean;
  /** Disables actions when the viewer is read-only. */
  disabled: boolean;
  /** id of the helper text element when disabled. */
  helperId?: string;
};

export const PastDueBanner = ({
  nextRetryLabel,
  onUpdatePaymentMethod,
  onOpenBillingPortal,
  updating,
  disabled,
  helperId,
}: Props) => {
  const t = useTranslation();
  return (
    <AlertMessage
      role="alert"
      tone="error"
      className="mb-0 rounded-lg px-5 py-4"
      actionPlacement="below"
      icon={
        <TriangleAlertIcon
          aria-hidden="true"
          className="mt-px size-5 shrink-0"
        />
      }
      action={
        <>
          <Button
            type="button"
            size="sm"
            onClick={onUpdatePaymentMethod}
            disabled={disabled || updating}
            aria-describedby={disabled ? helperId : undefined}
          >
            {updating ? <Spinner data-icon="inline-start" /> : null}
            {t("billing.actions.updatePaymentMethod")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenBillingPortal}
            disabled={disabled || updating}
            aria-describedby={disabled ? helperId : undefined}
          >
            {t("billing.actions.openBillingPortal")}
          </Button>
        </>
      }
    >
      <p className="font-semibold">{t("billing.pastDue.banner.title")}</p>
      <p>{t("billing.pastDue.banner.body")}</p>
      <p>
        {nextRetryLabel
          ? t("billing.pastDue.nextRetry", { date: nextRetryLabel })
          : t("billing.pastDue.nextRetryUnknown")}
      </p>
    </AlertMessage>
  );
};
