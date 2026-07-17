import type { Client, OperationResult } from "urql";
import {
  SyncEventChanges,
  SyncEventDetails,
  SyncEventScope,
  SyncEventsOverview,
  WorkspacePermissions,
} from "@/features/attendees/graphql/sync-operations";
import { SyncEventItems } from "@/features/items/graphql/item-operations";
import type { ResultOf } from "@/graphql";
import { AppError, fromCombinedError } from "@/lib/app-error";
import type { SyncTransport } from "./sync-transport.types";

const firstStartsAtOf = (
  dates: readonly { startsAt: string }[],
): string | null =>
  dates.length === 0
    ? null
    : ([...dates].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]
        ?.startsAt ?? null);

const EVENTS_OVERVIEW_PAGE_SIZE = 100;
type EventsOverviewData = ResultOf<typeof SyncEventsOverview>;
type EventsOverviewNode = Awaited<
  ReturnType<SyncTransport["fetchEventsOverview"]>
>[number];

/**
 * GraphQL implementation of the sync transport. The urql client owns auth
 * (bearer + refresh); this layer normalizes errors and shapes payloads for
 * the runners. Reads are idempotent, so the coordinator may retry them.
 */
export const createSyncTransport = (
  getClient: () => Client,
): SyncTransport => ({
  fetchEventsOverview: async (workspaceSlug) => {
    const nodes: EventsOverviewNode[] = [];
    let after: string | null = null;

    for (;;) {
      const result: OperationResult<
        EventsOverviewData,
        { workspaceSlug: string; after: string | null; first: number }
      > = await getClient()
        .query(SyncEventsOverview, {
          workspaceSlug,
          after,
          first: EVENTS_OVERVIEW_PAGE_SIZE,
        })
        .toPromise();
      if (result.error) throw fromCombinedError(result.error);
      const connection = result.data?.events;
      if (!connection) {
        throw new AppError({
          category: "serverFailure",
          message: "Event overview returned no data",
        });
      }
      nodes.push(
        ...connection.edges.map(({ node }) => ({
          id: node.id,
          slug: node.slug,
          name: node.name,
          timezone: node.timezone,
          status: node.status,
          scheduleState: node.scheduleState ?? null,
          permissions: node.permissions,
          firstStartsAt: firstStartsAtOf(node.dates),
          updatedAt: node.updatedAt,
        })),
      );
      if (!connection.pageInfo.hasNextPage) return nodes;
      const endCursor = connection.pageInfo.endCursor ?? null;
      if (endCursor === null || endCursor === after) {
        throw new AppError({
          category: "serverFailure",
          message: "Event overview pagination did not advance",
        });
      }
      after = endCursor;
    }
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
    const withAttendees = event.permissions.includes("attendee.view");
    const withGuestlists = event.permissions.includes("guestlist.view");
    const withCustomFields = event.permissions.includes(
      "guestlist.custom_fields.view",
    );
    const details =
      withAttendees || withGuestlists
        ? await getClient()
            .query(SyncEventDetails, {
              eventId,
              withAttendees,
              withGuestlists,
              withCustomFields,
            })
            .toPromise()
        : null;
    if (details?.error) throw fromCombinedError(details.error);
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
      guestlists: (details?.data?.guestlists ?? []).map((guestlist) => ({
        id: guestlist.id,
        name: guestlist.name,
        slug: guestlist.slug,
        codePrefix: guestlist.codePrefix,
        color: guestlist.color ?? null,
        status: guestlist.status,
        sortOrder: guestlist.sortOrder,
        customFields: (guestlist.customFields ?? []).map((field) => ({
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
      attendeeCount: details?.data?.event?.attendeeCount ?? 0,
    };
  },

  fetchEventChanges: async (
    eventId,
    after,
    first,
    withItems,
    withRemarks,
    withRelated,
  ) => {
    const result = await getClient()
      .query(SyncEventChanges, {
        eventId,
        after,
        first,
        withItems,
        withRemarks,
        withRelated,
      })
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
        // Left undefined when unasked — an empty list would read as "this
        // attendee has no items" and delete the operator's own rows.
        ...(edge.node.assignedItems
          ? {
              assignedItems: edge.node.assignedItems.map((item) => ({
                id: item.id,
                status: item.status,
                issuedAt: item.issuedAt ?? null,
                createdAt: item.createdAt,
                eventDate: item.eventDate ?? null,
                item: { ...item.item, color: item.item.color ?? null },
              })),
            }
          : {}),
        // Same undefined-when-unasked contract for the other gated children.
        ...(edge.node.remarks
          ? {
              remarks: edge.node.remarks.map((remark) => ({
                id: remark.id,
                body: remark.body,
                createdAt: remark.createdAt,
                updatedAt: remark.updatedAt,
                createdBy: remark.createdBy ?? null,
                createdByTitle: remark.createdByTitle ?? null,
              })),
            }
          : {}),
        ...(edge.node.relatedAttendees
          ? {
              relatedAttendees: edge.node.relatedAttendees.map((relation) => ({
                relationType: relation.relationType ?? null,
                attendee: { id: relation.attendee.id },
              })),
            }
          : {}),
      })),
      endCursor: connection.pageInfo.endCursor ?? null,
      resumeCursor: connection.resumeCursor ?? null,
      hasNextPage: connection.pageInfo.hasNextPage,
    };
  },

  fetchEventItems: async (eventId) => {
    const result = await getClient()
      .query(SyncEventItems, { eventId })
      .toPromise();
    if (result.error) throw fromCombinedError(result.error);
    return (result.data?.event?.items ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      color: item.color ?? null,
      icon: item.icon ?? null,
      appliesToMode: item.appliesToMode,
      assignmentScope: item.assignmentScope,
      status: item.status,
      sortOrder: item.sortOrder,
      updatedAt: item.updatedAt,
      quantityLimitMode: item.quantityLimitMode,
      quantityLimit: item.quantityLimit ?? null,
      dates: item.dates.map((date) => ({ id: date.id })),
      dateLimits: item.dateLimits.map((entry) => ({
        eventDate: { id: entry.eventDate.id },
        limit: entry.limit,
      })),
      targetGuestlists: item.targetGuestlists.map((guestlist) => ({
        id: guestlist.id,
      })),
    }));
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
