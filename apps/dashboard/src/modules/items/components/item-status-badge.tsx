import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { cn } from "@runsheet/ui/lib/utils";
import type { ItemStatus } from "@/modules/items/components/types";

export const ItemStatusBadge = ({
  status,
  className,
}: {
  status: ItemStatus;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  const active = status === "ACTIVE";
  return (
    <StatusBadge
      label={active ? t("items.status.active") : t("items.status.archived")}
      tone={active ? "success" : "neutral"}
      variant="outline"
      className={cn("h-[18px] px-2 text-or leading-none", className)}
    />
  );
};
