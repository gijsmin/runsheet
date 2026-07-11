import type { Client } from "urql";
import {
  SyncEventChanges,
  SyncEventScope,
  SyncEventsOverview,
  WorkspacePermissions,
} from "@/features/attendees/graphql/sync-operations";
import { fromCombinedError } from "@/lib/app-error";
import { AppError } from "@/lib/app-error";
import type { SyncTransport } from "./sync-transport.types";

const firstStartsAtOf = (
  dates: readonly { startsAt: string }[],
): string | null =>
  dates.length === 0
    ? null
    : ([...dates].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]
        ?.startsAt ?? null);

/**
 * GraphQL implementation of the sync transport. The urql client owns auth
 * (bearer + refresh); this layer normalizes errors and shapes payloads for
 * the runners. Reads are idempotent, so the coordinator may retry them.
 */
export const createSyncTransport = (
  getClient: () => Client,
): SyncTransport => ({
  fetchEventsOverview: async (workspaceSlug) => {
    const result = await getClient()
      .query(SyncEventsOverview, { workspaceSlug })
      .toPromise();
    if (result.error) throw fromCombinedError(result.error);
    const edges = result.data?.events.edges ?? [];
    return edges.map(({ node }) => ({
      id: node.id,
      slug: node.slug,
      name: node.name,
      timezone: node.timezone,
      status: node.status,
      scheduleState: node.scheduleState ?? null,
      firstStartsAt: firstStartsAtOf(node.dates),
      updatedAt: node.updatedAt,
    }));
  },

  fetchEventScope: async (eventId) => {
    const result = await getClient()
      .query(SyncEventScope, { eventId })
      .toPromise();
    if (result.error) throw fromCombinedError(result.error);
    const event = result.data?.event;
    if (!event) {
      throw new AppError({
        category: "notFound",
        message: "Event no longer exists",
      });
    }
    return {
      event: {
        id: event.id,
        slug: event.slug,
        name: event.name,
        timezone: event.timezone,
        status: event.status,
        scheduleState: event.scheduleState ?? null,
        permissions: event.permissions,
        updatedAt: event.updatedAt,
        dates: event.dates.map((date) => ({
          id: date.id,
          startsAt: date.startsAt,
          endsAt: date.endsAt,
          name: date.name ?? null,
          isShowDay: date.isShowDay,
        })),
      },
      guestlists: (result.data?.guestlists ?? []).map((guestlist) => ({
        id: guestlist.id,
        name: guestlist.name,
        slug: guestlist.slug,
        codePrefix: guestlist.codePrefix,
        color: guestlist.color ?? null,
        status: guestlist.status,
        sortOrder: guestlist.sortOrder,
        customFields: guestlist.customFields.map((field) => ({
          id: field.id,
          label: field.label,
          key: field.key,
          type: field.type,
          required: field.required,
          options: field.options,
          sortOrder: field.sortOrder,
          status: field.status,
        })),
      })),
      attendeeCount: event.attendeeCount ?? 0,
    };
  },

  fetchEventChanges: async (eventId, after, first) => {
    const result = await getClient()
      .query(SyncEventChanges, { eventId, after, first })
      .toPromise();
    if (result.error) throw fromCombinedError(result.error);
    const connection = result.data?.mobileEventChanges;
    if (!connection) {
      throw new AppError({
        category: "serverFailure",
        message: "Change feed returned no data",
      });
    }
    return {
      nodes: connection.edges.map((edge) => ({
        ...edge.node,
        email: edge.node.email ?? null,
        deletedAt: edge.node.deletedAt ?? null,
        checkIns: edge.node.checkIns.map((checkIn) => ({
          id: checkIn.id,
          checkedInAt: checkIn.checkedInAt,
          eventDate: checkIn.eventDate ?? null,
          checkedInBy: checkIn.checkedInBy ?? null,
        })),
        assignedItems: edge.node.assignedItems.map((item) => ({
          id: item.id,
          status: item.status,
          issuedAt: item.issuedAt ?? null,
          eventDate: item.eventDate ?? null,
          item: item.item,
        })),
      })),
      endCursor: connection.pageInfo.endCursor ?? null,
      hasNextPage: connection.pageInfo.hasNextPage,
    };
  },

  fetchWorkspacePermissions: async (workspaceSlug) => {
    const result = await getClient()
      .query(WorkspacePermissions, { slug: workspaceSlug })
      .toPromise();
    if (result.error) throw fromCombinedError(result.error);
    const workspace = result.data?.workspaceBySlug;
    if (!workspace) return null;
    return { workspaceId: workspace.id, permissions: workspace.permissions };
  },
});
