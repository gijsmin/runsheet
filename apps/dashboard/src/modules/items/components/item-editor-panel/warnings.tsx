import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { RotateCcwIcon } from "lucide-react";

export const ArchivedItemWarning = ({
  canRestore,
  onRestore,
}: {
  canRestore: boolean;
  onRestore: () => void;
}) => {
  const t = useTranslation();
  return (
    <AlertMessage
      tone="warning"
      className="mb-0 shrink-0 rounded-none border-x-0 border-t-0"
      action={
        canRestore ? (
          <Button type="button" size="sm" variant="outline" onClick={onRestore}>
            <RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
            {t("items.actions.restore")}
          </Button>
        ) : null
      }
    >
      <strong>{t("items.detail.archivedTitle")}</strong>{" "}
      {t("items.detail.archivedDescription")}
    </AlertMessage>
  );
};

export const EventArchivedItemWarning = () => {
  const t = useTranslation();
  return (
    <AlertMessage
      tone="warning"
      className="mb-0 shrink-0 rounded-none border-x-0 border-t-0"
    >
      <strong>{t("items.detail.eventArchivedTitle")}</strong>{" "}
      {t("items.detail.eventArchivedDescription")}
    </AlertMessage>
  );
};
