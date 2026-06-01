import type { FormattedActivityRow } from "@/modules/workspaces/activity/lib/activity-model";

export const ActivityTitle = ({
  title,
}: {
  title: FormattedActivityRow["title"];
}) => (
  <p className="min-w-0 truncate text-settings-subtitle leading-5 text-text-1">
    {title.prefix ? <span>{title.prefix} </span> : null}
    {title.subject ? (
      <span className="font-semibold text-foreground underline decoration-border-3 decoration-dotted underline-offset-4">
        {title.subject}
      </span>
    ) : null}
    {title.suffix ? <span>{title.suffix}</span> : null}
  </p>
);
