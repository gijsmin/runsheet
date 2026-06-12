import { cn } from "@runsheet/ui/lib/utils";
import type {
  ActivityDensity,
  FormattedActivityRow,
} from "@/modules/activity/lib/activity-model";
import { activityDensityClasses } from "@/modules/activity/lib/activity-row-display";

export const ActivityTitle = ({
  title,
  density = "default",
}: {
  title: FormattedActivityRow["title"];
  density?: ActivityDensity;
}) => (
  <p
    className={cn("min-w-0 text-text-1", activityDensityClasses(density).title)}
  >
    {title.prefix ? <span>{title.prefix} </span> : null}
    {title.subject ? (
      <span className="font-semibold text-foreground underline-offset-4">
        {title.subject}
      </span>
    ) : null}
    {title.suffix ? <span>{title.suffix}</span> : null}
  </p>
);
