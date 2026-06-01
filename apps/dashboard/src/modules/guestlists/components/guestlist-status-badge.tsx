import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";

type GuestlistStatusBadgeProps = {
  status: GuestlistRecord["status"];
};

export const GuestlistStatusBadge = ({ status }: GuestlistStatusBadgeProps) => {
  const t = useTranslation();
  return status === "ACTIVE" ? (
    <StatusBadge
      label={t("guestlists.list.active")}
      tone="success"
      variant="outline"
    />
  ) : (
    <StatusBadge
      label={t("guestlists.list.archived")}
      tone="neutral"
      variant="outline"
    />
  );
};
