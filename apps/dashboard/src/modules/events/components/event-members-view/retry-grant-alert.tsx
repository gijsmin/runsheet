import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { coerceAppError } from "@/lib/app-error";
import type { EventMembersViewProps } from "@/modules/events/components/event-members-view/types";

export const EventMembersRetryGrantAlert = ({
  busy,
  retryGrant,
  retryGrantErrorKey,
  onRetryGrant,
  onRetryGrantFailed,
}: Pick<
  EventMembersViewProps,
  | "busy"
  | "retryGrant"
  | "retryGrantErrorKey"
  | "onRetryGrant"
  | "onRetryGrantFailed"
>) => {
  const t = useTranslation();
  if (!retryGrant) return null;

  return (
    <AlertMessage
      tone="warning"
      size="sm"
      title={t(
        retryGrantErrorKey ??
          "events.settings.memberships.errors.partialFailure",
      )}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => {
            void onRetryGrant(retryGrant).catch((caught) =>
              onRetryGrantFailed(coerceAppError(caught)),
            );
          }}
        >
          {t("events.settings.memberships.errors.retry")}
        </Button>
      }
    >
      {t("events.settings.memberships.errors.retryToFinish")}
    </AlertMessage>
  );
};
