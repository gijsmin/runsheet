import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { CalendarXIcon, RotateCcwIcon } from "lucide-react";

type Props = {
  cancelAtDateLabel: string | null;
  onReactivate?: (() => void) | undefined;
  reactivating?: boolean | undefined;
  reactivateDisabled?: boolean | undefined;
  helperId?: string | undefined;
};

export const CancelingNotice = ({
  cancelAtDateLabel,
  onReactivate,
  reactivating = false,
  reactivateDisabled = false,
  helperId,
}: Props) => {
  const t = useTranslation();
  if (!cancelAtDateLabel) return null;
  return (
    <AlertMessage
      role="status"
      tone="warning"
      className="mb-0 rounded-lg px-4 py-3"
      title={t("billing.card.canceling", { date: cancelAtDateLabel })}
      icon={
        <CalendarXIcon aria-hidden="true" className="mt-px size-4 shrink-0" />
      }
      action={
        onReactivate ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onReactivate}
            disabled={reactivateDisabled}
            aria-describedby={helperId}
          >
            {reactivating ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <RotateCcwIcon
                data-icon="inline-start"
                aria-hidden="true"
                className="size-4"
              />
            )}
            {t("billing.actions.reactivateSubscription")}
          </Button>
        ) : undefined
      }
      actionAlign="start"
    >
      <p className="mt-1 text-sm/6 text-status-yellow-fg/85">
        {t("billing.card.cancelingHelp")}
      </p>
    </AlertMessage>
  );
};
