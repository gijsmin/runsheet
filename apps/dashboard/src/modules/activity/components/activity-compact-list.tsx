import {
  ActivityRow,
  type ActorOption,
} from "@/modules/activity/components/activity-row";
import type {
  ActivityFormatContext,
  ActivityRowForDisplay,
} from "@/modules/activity/lib/activity-feed";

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
  formatContext = {},
  hideAttendeeBadge = false,
  hideEventBadge = false,
}: {
  rows: readonly TRow[];
  workspaceSlug: string;
  actorOptionsById?: ReadonlyMap<string, ActorOption>;
  formatContext?: ActivityFormatContext;
  /** Hides per-row attendee chips when the whole feed is scoped to one attendee. */
  hideAttendeeBadge?: boolean;
  /** Hides per-row event chips when the whole feed is scoped to one event. */
  hideEventBadge?: boolean;
}) => (
  <div>
    {rows.map((row) => (
      <ActivityRow
        key={row.id}
        row={row}
        workspaceSlug={workspaceSlug}
        actorOptionsById={actorOptionsById}
        formatContext={formatContext}
        compactTimestamp
        hideAttendeeBadge={hideAttendeeBadge}
        hideEventBadge={hideEventBadge}
      />
    ))}
  </div>
);
