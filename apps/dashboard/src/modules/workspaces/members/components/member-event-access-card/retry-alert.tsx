import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";

export const MemberEventAccessRetryAlert = ({
  onRetry,
}: {
  onRetry: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="mt-3">
      <AlertMessage
        tone="warning"
        title={t("members.errors.eventRoleChangePartialFailure")}
      >
        {t("members.eventAccess.retryGrant")}
      </AlertMessage>
      <Button type="button" size="sm" variant="outline" onClick={onRetry}>
        {t("members.eventAccess.retryGrant")}
      </Button>
    </div>
  );
};
