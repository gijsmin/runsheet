import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@runsheet/ui/components/ui/tooltip";
import { InfoIcon } from "lucide-react";

/**
 * The event-default briefing row. Rendered visibly but with **no enable action**
 * (OQ-A keeps event-default resolution gated off): a static "Off" badge plus a
 * tooltip explaining that enabling it is a separate decision. It is never
 * settable from this UI.
 */
export const BriefingEventDefaultRow = () => {
  const t = useTranslation();

  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="truncate font-medium text-sm text-text-1">
          {t("templates.assignments.eventDefault.label")}
        </span>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                className="grid size-5 shrink-0 place-items-center rounded text-text-3 hover:text-foreground"
                aria-label={t("templates.assignments.eventDefault.help")}
              />
            }
          >
            <InfoIcon className="size-3.5" aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>
            {t("templates.assignments.eventDefault.help")}
          </TooltipContent>
        </Tooltip>
      </div>
      <Badge variant="secondary" className="text-text-3">
        {t("templates.assignments.eventDefault.stateOff")}
      </Badge>
    </div>
  );
};
