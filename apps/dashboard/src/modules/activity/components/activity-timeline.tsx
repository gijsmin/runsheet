import { useTranslation } from "@runsheet/i18n";
import {
  ActivityRow,
  type ActorOption,
} from "@/modules/activity/components/activity-row";
import type {
  ActivityFormatContext,
  ActivityPeriodLabel,
  ActivityRowForDisplay,
} from "@/modules/activity/lib/activity-feed";
import type { ActivityDensity } from "@/modules/activity/lib/activity-model";

export const ActivityTimeline = <
  TRow extends ActivityRowForDisplay & { id: string },
>({
  actorOptionsById,
  density = "default",
  formatContext,
  groups,
  hideAttendeeBadge,
  hideEventBadge,
  workspaceSlug,
}: {
  actorOptionsById: ReadonlyMap<string, ActorOption>;
  /** Render density passed to every row. Defaults to the full workspace layout. */
  density?: ActivityDensity;
  formatContext: ActivityFormatContext;
  groups: Array<{ label: ActivityPeriodLabel; rows: TRow[] }>;
  /** Hides per-row attendee chips. Defaults from `density` when omitted. */
  hideAttendeeBadge?: boolean;
  /** Hides per-row event chips. Defaults from `density` when omitted. */
  hideEventBadge?: boolean;
  workspaceSlug: string;
}) => {
  const t = useTranslation();

  return (
    <div className="overflow-hidden rounded-lg border border-border-1 bg-surface">
      {groups.map((group) => (
        <section key={group.label} className="flex flex-col">
          <div className="flex items-center justify-between border-border-1 border-b bg-surface-2 px-4 py-2">
            <span className="font-semibold text-or text-text-3 uppercase tracking-wider">
              {t(group.label)}
            </span>
            <span className="font-mono text-or text-text-3">
              {formatGroupDate(group.rows[0]?.createdAt)}
            </span>
          </div>
          {group.rows.map((row) => (
            <ActivityRow
              key={row.id}
              row={row}
              workspaceSlug={workspaceSlug}
              actorOptionsById={actorOptionsById}
              density={density}
              formatContext={formatContext}
              hideAttendeeBadge={hideAttendeeBadge}
              hideEventBadge={hideEventBadge}
              compactTimestamp={group.label !== "activity.period.earlier"}
            />
          ))}
        </section>
      ))}
    </div>
  );
};

const formatGroupDate = (value: string | undefined): string => {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
};
