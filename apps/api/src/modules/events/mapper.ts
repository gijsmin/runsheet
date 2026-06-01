import type { EventScheduleState, EventStatus } from "@generated/resolvers";
import type { Event } from "@runsheet/database";
import { toGqlEventStatus } from "./helpers/graphql-enums";

/**
 * Parent shape passed from event query/mutation resolvers to the `Event` field
 * resolvers. Scalars are already in GraphQL form; the `workspace` relation is
 * hydrated from `workspaceId` by the field resolver. Internal persistence
 * markers (the delete timestamp) are intentionally absent so they cannot
 * leak into GraphQL responses.
 */
export type EventParent = {
  id: string;
  workspaceId: string;
  slug: string;
  imageFileId: string | null;
  name: string;
  description: string | null;
  location: string | null;
  timezone: string;
  status: EventStatus;
  scheduleState: EventScheduleState | null;
  archivedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps an event DB row plus optional derived schedule state to the GraphQL parent shape. */
export const toEventParent = (
  row: Event,
  scheduleState: EventScheduleState | null = null,
): EventParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  slug: row.slug,
  imageFileId: row.imageFileId,
  name: row.name,
  description: row.description,
  location: row.location,
  timezone: row.timezone,
  status: toGqlEventStatus(row.status),
  scheduleState,
  archivedAt: row.archivedAt,
  deletedAt: row.deletedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
