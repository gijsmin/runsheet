import type {
  EventsFilter as GraphQLEventsFilter,
  EventsSort as GraphQLEventsSort,
  QueryResolvers,
} from "@generated/resolvers";
import {
  eventsConnectionArgsSchema,
  eventsConnectionFilterSchema,
} from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { decodeEventsCursor } from "../helpers/cursor";
import { deriveScheduleState } from "../helpers/schedule-state";
import { type EventParent, toEventParent } from "../mapper";

const DEFAULT_FIRST = 25;
const DEFAULT_SORT: GraphQLEventsSort = {
  field: "DATE",
  direction: "DESC",
};

type EventsConnectionResult = {
  edges: Array<{ cursor: string; node: EventParent }>;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  totalCount: number;
};

const emptyConnection = (): EventsConnectionResult => ({
  edges: [],
  pageInfo: { hasNextPage: false, endCursor: null },
  totalCount: 0,
});

/**
 * Lists events for a workspace as a relay-style cursor connection. The
 * resolver returns an empty connection for missing or inaccessible
 * workspaces (no FORBIDDEN, no existence leak — aligns with
 * `workspaceBySlug`'s null-on-both posture). Permission filtering happens in
 * the repository before page slicing, so a returned page is always full when
 * `hasNextPage` is true.
 */
export const eventsResolver: NonNullable<QueryResolvers["events"]> = async (
  _parent,
  args,
  ctx,
): Promise<EventsConnectionResult> => {
  requireAuth(ctx);

  const workspace = await ctx.repos.workspaces.findBySlug(args.workspaceSlug);
  if (!workspace) return emptyConnection();

  // Per-event visibility is enforced inside `listConnectionForWorkspace`: a row
  // is only returned when the viewer has an active workspace membership whose
  // role grants `event.view` workspace-wide OR a per-event membership granting
  // `event.view` on that event. Non-members get an empty page. We therefore do
  // not gate on `workspace.view` here — doing so wrongly hid events from members
  // who only have per-event access.

  const sort = args.sort ?? DEFAULT_SORT;
  const filter = parseEventsFilter(
    parseInput(eventsConnectionFilterSchema, args.filter ?? null, {
      code: "INVALID_FILTER",
    }),
  );
  const { first, after } = parseInput(
    eventsConnectionArgsSchema,
    { first: args.first ?? DEFAULT_FIRST, after: args.after ?? null },
    { code: "INVALID_FILTER" },
  );

  if (after !== null) {
    const decoded = decodeEventsCursor(after, sort.field);
    if (!decoded) {
      throw new ApiError("INVALID_FILTER", "Invalid pagination cursor");
    }
  }

  const page = await ctx.repos.events.listConnectionForWorkspace({
    workspaceId: workspace.id,
    viewerId: ctx.user.id,
    filter,
    sort,
    first,
    after,
  });

  if (page.rows.length === 0) {
    return {
      edges: [],
      pageInfo: { hasNextPage: page.hasNextPage, endCursor: page.endCursor },
      totalCount: page.totalCount,
    };
  }

  const eventIds = page.rows.map((r) => r.id);
  const dates = await ctx.repos.eventDates.listForEvents({ eventIds });
  const datesByEvent = new Map<string, typeof dates>();
  for (const d of dates) {
    const bucket = datesByEvent.get(d.eventId);
    if (bucket) bucket.push(d);
    else datesByEvent.set(d.eventId, [d]);
  }
  for (const eventId of eventIds) {
    ctx.loaders.eventDatesByEventId
      .clear(eventId)
      .prime(eventId, datesByEvent.get(eventId) ?? []);
  }

  const edges = page.rows.map((row, idx) => ({
    cursor: page.cursors[idx] ?? "",
    node: toEventParent(
      row,
      deriveScheduleState({
        status: row.status,
        dates: datesByEvent.get(row.id) ?? [],
      }),
    ),
  }));

  return {
    edges,
    pageInfo: { hasNextPage: page.hasNextPage, endCursor: page.endCursor },
    totalCount: page.totalCount,
  };
};

/** Normalizes a validated events filter from GraphQL enums to repository values. */
const parseEventsFilter = (filter: {
  status: GraphQLEventsFilter["status"] | undefined;
  scheduleState: GraphQLEventsFilter["scheduleState"] | undefined;
  search: string | undefined;
}): {
  status?: "draft" | "active" | "archived";
  scheduleState?: "UPCOMING" | "CURRENT" | "PAST";
  search?: string;
} => {
  const out: {
    status?: "draft" | "active" | "archived";
    scheduleState?: "UPCOMING" | "CURRENT" | "PAST";
    search?: string;
  } = {};
  if (filter.status) {
    out.status =
      filter.status === "DRAFT"
        ? "draft"
        : filter.status === "ACTIVE"
          ? "active"
          : "archived";
  }
  if (filter.scheduleState) out.scheduleState = filter.scheduleState;
  if (filter.search) {
    const trimmed = filter.search.trim();
    if (trimmed.length > 0) out.search = trimmed;
  }
  return out;
};
