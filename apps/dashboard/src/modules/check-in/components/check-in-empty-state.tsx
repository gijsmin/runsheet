import { useTranslation } from "@runsheet/i18n";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import { UsersIcon } from "lucide-react";

/** Right-pane placeholder shown until an attendee is selected. */
export const CheckInEmptyState = () => {
  const t = useTranslation();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-surface-3 text-text-3">
        <UsersIcon className="size-6" />
      </span>
      <div>
        <p className="font-semibold text-[12.5px] text-foreground">
          {t("events.checkIn.empty.title")}
        </p>
        <p className="mt-1 max-w-xs text-[12px] text-text-3">
          {t("events.checkIn.empty.body")}
        </p>
      </div>
      <div className="flex items-center gap-4 text-[11px] text-text-3">
        <span className="flex items-center gap-1.5">
          <Kbd>/</Kbd>
          {t("events.checkIn.empty.searchHint")}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↵</Kbd>
          {t("events.checkIn.empty.openHint")}
        </span>
      </div>
    </div>
  );
};
