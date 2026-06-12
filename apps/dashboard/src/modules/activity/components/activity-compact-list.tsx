import {
  ActivityRow,
  type ActorOption,
} from "@/modules/activity/components/activity-row";
import type {
  ActivityFormatContext,
  ActivityRowForDisplay,
} from "@/modules/activity/lib/activity-feed";
import type { ActivityDensity } from "@/modules/activity/lib/activity-model";

const EMPTY_ACTOR_OPTIONS: ReadonlyMap<string, ActorOption> = new Map();

/**
 * Compact, surface-less list of activity rows — the card-sized sibling of
 * `ActivityTimeline`. Renders the shared `ActivityRow` with `compactTimestamp`,
 * without date-group headers or an outer border, so the caller supplies its own
 * surface (and any "view all" footer). Pass `hideAttendeeBadge` / `hideEventBadge`
 * when the feed is already scoped to a single attendee / event so the per-row
 * chips don't repeat the same context. Actor names still resolve from each row;
 * `actorOptionsById` / `formatContext` only enrich member/role links and default
 * to empty (the same configuration the workspace + attendee feeds already use).
 */
export const ActivityCompactList = <
  TRow extends ActivityRowForDisplay & { id: string },
>({
  rows,
  workspaceSlug,
  actorOptionsById = EMPTY_ACTOR_OPTIONS,
  density = "default",
  formatContext = {},
  hideAttendeeBadge,
  hideEventBadge,
}: {
  rows: readonly TRow[];
  workspaceSlug: string;
  actorOptionsById?: ReadonlyMap<string, ActorOption>;
  /** Render density passed to every row. Defaults to the full workspace layout. */
  density?: ActivityDensity;
  formatContext?: ActivityFormatContext;
  /** Hides per-row attendee chips. Defaults from `density` when omitted. */
  hideAttendeeBadge?: boolean;
  /** Hides per-row event chips. Defaults from `density` when omitted. */
  hideEventBadge?: boolean;
}) => (
  <div>
    {rows.map((row) => (
      <ActivityRow
        key={row.id}
        row={row}
        workspaceSlug={workspaceSlug}
        actorOptionsById={actorOptionsById}
        density={density}
        formatContext={formatContext}
        compactTimestamp
        hideAttendeeBadge={hideAttendeeBadge}
        hideEventBadge={hideEventBadge}
      />
    ))}
  </div>
);
