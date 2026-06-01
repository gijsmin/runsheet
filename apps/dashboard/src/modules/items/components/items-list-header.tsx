import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ArchiveIcon, EyeIcon } from "lucide-react";

/** Archived / view-only banners for the items list panel. The page title and
 *  "New item" action live in the app topbar. */
export const ItemsListHeader = ({
  isArchivedEvent,
  viewOnly,
}: {
  isArchivedEvent: boolean;
  viewOnly: boolean;
}) => {
  const t = useTranslation();
  if (isArchivedEvent) {
    return (
      <AlertMessage
        tone="warning"
        icon={<ArchiveIcon className="mt-px size-4" aria-hidden="true" />}
        className="mb-0 rounded-none border-x-0 border-t-0"
      >
        <strong>{t("items.banners.eventArchivedTitle")}</strong>{" "}
        {t("items.banners.eventArchivedDescription")}
      </AlertMessage>
    );
  }
  if (viewOnly) {
    return (
      <AlertMessage
        tone="neutral"
        icon={<EyeIcon className="mt-px size-4" aria-hidden="true" />}
        className="mb-0 rounded-none border-x-0 border-t-0"
      >
        <strong>{t("items.banners.viewOnlyTitle")}</strong>{" "}
        {t("items.banners.viewOnlyDescription")}
      </AlertMessage>
    );
  }
  return null;
};
