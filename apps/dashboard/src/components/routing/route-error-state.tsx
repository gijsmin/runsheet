import { useTranslation } from "@runsheet/i18n";
import { ErrorState } from "@runsheet/ui/components/feedback/error-state";
import { Button } from "@runsheet/ui/components/ui/button";
import { RefreshCwIcon } from "lucide-react";

type Props = {
  message?: string | undefined;
  onRetry?: (() => void) | undefined;
  fullScreen?: boolean | undefined;
};

/** Compact route-level error state for auth/bootstrap failures. */
export const RouteErrorState = ({
  message,
  onRetry,
  fullScreen = false,
}: Props) => {
  const t = useTranslation();
  return (
    <ErrorState
      role="alert"
      tone="danger"
      fullScreen={fullScreen}
      icon={<RefreshCwIcon aria-hidden="true" />}
      title={t("errors.somethingWentWrongTitle")}
      description={message ?? t("errors.somethingWentWrongBody")}
      actions={
        onRetry ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
            {t("common.refresh")}
          </Button>
        ) : null
      }
    />
  );
};
