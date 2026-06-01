import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import { getEventStatusDisplay } from "@/modules/events/lib/event-display";

export const EventStatusSection = ({ event }: { event: ActiveEvent }) => {
  const t = useTranslation();
  const status = getEventStatusDisplay(event);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium text-foreground text-sm">
        {t("events.settings.general.status.title")}
      </h2>
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border-1 bg-surface px-3 py-2.5">
        <span className="text-text-3 text-xs">
          {t("events.settings.general.status.statusLabel")}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-medium text-xs",
            status.className,
          )}
        >
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full", status.dotClassName)}
          />
          {t(status.labelKey)}
        </span>
      </div>
    </section>
  );
};
