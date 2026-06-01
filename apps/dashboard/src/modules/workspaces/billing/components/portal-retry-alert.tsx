import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";

type Props = {
  onRetry: () => void;
  retrying?: boolean;
};

export const PortalRetryAlert = ({ onRetry, retrying }: Props) => {
  const t = useTranslation();
  return (
    <AlertMessage
      tone="error"
      title={t("billing.portal.error.title")}
      className="mb-0"
      actionPlacement="below"
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={retrying}
        >
          {t("billing.actions.tryAgain")}
        </Button>
      }
    >
      <p>{t("billing.portal.error.body")}</p>
    </AlertMessage>
  );
};
