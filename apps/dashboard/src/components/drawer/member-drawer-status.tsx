import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";

/** Active member status badge — green outlined pill. */
export const ActiveStatusBadge = () => {
  const t = useTranslation();
  return (
    <StatusBadge
      label={t("members.table.active")}
      tone="success"
      variant="outline"
      className="h-5 px-2 text-or"
    />
  );
};

/** Pending invitation status badge — yellow outlined pill. */
export const PendingInviteStatusBadge = () => {
  const t = useTranslation();
  return (
    <StatusBadge
      label={t("members.table.pendingInvite")}
      tone="warning"
      variant="outline"
      className="h-5 px-2 text-or"
    />
  );
};
