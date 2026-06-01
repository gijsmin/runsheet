import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ArchiveIcon, EyeIcon } from "lucide-react";

/** Archived / view-only banners for the guestlists list pane. The page title
 *  and "New guestlist" action live in the main pane topbar. */
export const GuestlistsListHeader = ({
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
        <strong>{t("guestlists.banners.eventArchivedTitle")}</strong>{" "}
        {t("guestlists.banners.eventArchivedDescription")}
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
        <strong>{t("guestlists.banners.viewOnlyTitle")}</strong>{" "}
        {t("guestlists.banners.viewOnlyDescription")}
      </AlertMessage>
    );
  }
  return null;
};
