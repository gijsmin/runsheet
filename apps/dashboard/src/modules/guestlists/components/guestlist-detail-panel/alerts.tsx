import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { RotateCcwIcon } from "lucide-react";

type GuestlistDetailAlertsProps = {
  showArchived: boolean;
  showEventArchived: boolean;
  canRestore: boolean;
  onRestore: () => void;
};

/** Renders archived-state warnings above the guestlist detail tabs. */
export const GuestlistDetailAlerts = ({
  showArchived,
  showEventArchived,
  canRestore,
  onRestore,
}: GuestlistDetailAlertsProps) => {
  const t = useTranslation();
  return (
    <>
      {showArchived ? (
        <AlertMessage
          tone="warning"
          className="mb-0 shrink-0 rounded-none border-x-0 border-t-0"
          action={
            canRestore ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onRestore}
              >
                <RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
                {t("guestlists.actions.restore")}
              </Button>
            ) : null
          }
        >
          <strong>{t("guestlists.detail.archivedTitle")}</strong>{" "}
          {t("guestlists.detail.archivedDescription")}
        </AlertMessage>
      ) : null}

      {showEventArchived ? (
        <AlertMessage
          tone="warning"
          className="mb-0 shrink-0 rounded-none border-x-0 border-t-0"
        >
          <strong>{t("guestlists.detail.eventArchivedTitle")}</strong>{" "}
          {t("guestlists.detail.eventArchivedDescription")}
        </AlertMessage>
      ) : null}
    </>
  );
};
