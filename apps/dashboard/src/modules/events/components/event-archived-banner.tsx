import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ArchiveIcon } from "lucide-react";

/** Read-only notice shown when the active event is archived. */
export const EventArchivedBanner = () => {
  const t = useTranslation();

  return (
    <AlertMessage
      role="status"
      tone="warning"
      className="mb-0 rounded-lg px-5 py-4"
      icon={
        <ArchiveIcon aria-hidden="true" className="mt-px size-5 shrink-0" />
      }
    >
      <p className="font-semibold">{t("events.shell.archived.title")}</p>
      <p>{t("events.shell.archived.body")}</p>
    </AlertMessage>
  );
};
