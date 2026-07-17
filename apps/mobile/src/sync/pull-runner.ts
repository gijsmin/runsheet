import { saveWorkspacePermissions } from "@/db/account-cache";
import type { AppDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import {
  evictEventAttendeeData,
  evictEventData,
  isLocalDataOwnedBy,
} from "@/db/maintenance";
import {
  evictEventRelations,
  evictEventRemarks,
} from "@/features/attendees/repositories/attendee-remark-repository";
import {
  applyPulledAttendees,
  evictEventCheckIns,
  sweepAbsentAttendees,
} from "@/features/attendees/repositories/attendee-repository";
import {
  getEventPermissions,
  getEventSyncMeta,
  listEventIdsForWorkspace,
  resetEventSyncCursor,
  saveEventSyncMeta,
  upsertEventScope,
  upsertEventsOverview,
} from "@/features/events/repositories/event-repository";
import { canReadItems } from "@/features/items/lib/item-permissions";
import { evictEventAssignedItems } from "@/features/items/repositories/assigned-item-repository";
import {
  evictEventItems,
  replaceEventItems,
} from "@/features/items/repositories/item-catalog-repository";
import { AppError } from "@/lib/app-error";
import { traceOperation } from "@/observability/tracing";
import { hasActiveAttendeeCreate } from "./outbox-repository";
import type { SyncTransport } from "./sync-transport.types";

const PAGE_SIZE = 100;

export type PullProgress = { page: number; totalCount: number | null };

export type PullScope = {
  accountId: string;
  workspaceId: string;
  eventId: string;
};

const reconcileProjectionPermissions = (
  db: AppDb,
  scope: { workspaceId: string; eventId: string },
  previous: readonly string[],
  next: readonly string[],
): void => {
  const hadAttendees = previous.includes("attendee.view");
  const hasAttendees = next.includes("attendee.view");
  if (!hasAttendees) {
    evictEventAttendeeData(db, scope.eventId);
    return;
  }

  const hadItems = canReadItems(previous);
  const hasItems = canReadItems(next);
  const projections = [
    [hadItems, hasItems],
    [
      previous.includes("attendee.remarks.view"),
      next.includes("attendee.remarks.view"),
    ],
    [
      previous.includes("attendee.related.view"),
      next.includes("attendee.related.view"),
    ],
    [previous.includes("checkin.view"), next.includes("checkin.view")],
  ] as const;

  if (hadItems && !hasItems) evictEventAssignedItems(db, scope.eventId);
  if (previous.includes("item.view") && !next.includes("item.view")) {
    evictEventItems(db, scope.eventId);
  }
  if (previous.includes("checkin.view") && !next.includes("checkin.view")) {
    evictEventCheckIns(db, scope.eventId);
  }
  if (projections.some(([had, has]) => !had && has)) {
    resetEventSyncCursor(db, scope.workspaceId, scope.eventId);
  }
  if (!hadAttendees) resetEventSyncCursor(db, scope.workspaceId, scope.eventId);
};

/**
 * Downloads one event scope: metadata + guestlists, then drains the change
 * feed page by page (transaction per page, cursor persisted after each page —
 * an interrupted drain resumes where it stopped). A drain that started from
 * the beginning is a full snapshot, so it ends with a generation sweep that
 * removes rows the server no longer returns.
 */
export const runPull = async (
  db: AppDb,
  transport: SyncTransport,
  scope: PullScope,
  onProgress?: (progress: PullProgress) => void,
): Promise<boolean> => {
  if (
    !isLocalDataOwnedBy(db, scope.accountId) ||
    hasActiveAttendeeCreate(db, scope)
  ) {
    return false;
  }
  const previousPermissions = getEventPermissions(db, scope.eventId);
  const scopePayload = await transport.fetchEventScope(scope.eventId);
  if (!isLocalDataOwnedBy(db, scope.accountId)) return false;
  upsertEventScope(
    db,
    { accountId: scope.accountId, workspaceId: scope.workspaceId },
    scopePayload.event,
    scopePayload.guestlists,
  );
  emitInvalidation(`events:${scope.workspaceId}`);
  reconcileProjectionPermissions(
    db,
    scope,
    previousPermissions,
    scopePayload.event.permissions,
  );

  if (!scopePayload.event.permissions.includes("attendee.view")) {
    emitInvalidation(`attendees:${scope.eventId}`, "outbox");
    return true;
  }

  const guestlistNamesById = new Map(
    scopePayload.guestlists.map((guestlist) => [guestlist.id, guestlist.name]),
  );

  // `Event.items` is gated on `item.view` alone, and `Attendee.assignedItems`
  // *throws* without `item.view` or `item.assign` — so both are decided from the
  // permissions the scope pull just handed us, before anything asks for them.
  // Remarks and relations follow the same throw-without-permission contract.
  const permissions = scopePayload.event.permissions;
  const withItems = canReadItems(permissions);
  const withRemarks = permissions.includes("attendee.remarks.view");
  const withRelated = permissions.includes("attendee.related.view");
  if (permissions.includes("item.view")) {
    const itemNodes = await transport.fetchEventItems(scope.eventId);
    if (!isLocalDataOwnedBy(db, scope.accountId)) return false;
    replaceEventItems(
      db,
      { workspaceId: scope.workspaceId, eventId: scope.eventId },
      itemNodes,
    );
    emitInvalidation(`attendees:${scope.eventId}`);
  }
  // Losing the view permission actively clears the local copies: cached
  // internal notes under revoked access are a leak, not a convenience.
  if (!withRemarks) evictEventRemarks(db, scope.eventId);
  if (!withRelated) evictEventRelations(db, scope.eventId);

  const meta = getEventSyncMeta(db, scope.workspaceId, scope.eventId);
  const startedFromBeginning =
    meta.changesCursor === null || meta.fullSnapshotGeneration !== null;
  const generation = meta.fullSnapshotGeneration ?? meta.syncGeneration + 1;

  if (meta.changesCursor === null && meta.fullSnapshotGeneration === null) {
    saveEventSyncMeta(db, scope.workspaceId, scope.eventId, {
      fullSnapshotGeneration: generation,
    });
  }

  let cursor = meta.changesCursor;
  let page = 0;
  let hasNextPage = true;
  while (hasNextPage) {
    const result = await transport.fetchEventChanges(
      scope.eventId,
      cursor,
      PAGE_SIZE,
      withItems,
      withRemarks,
      withRelated,
    );
    if (!isLocalDataOwnedBy(db, scope.accountId)) return false;
    if (
      (result.nodes.length > 0 || result.hasNextPage) &&
      (result.endCursor === null || result.endCursor === cursor)
    ) {
      throw new AppError({
        category: "serverFailure",
        message: "Change feed pagination did not advance",
      });
    }
    page += 1;
    onProgress?.({
      page,
      totalCount: startedFromBeginning ? scopePayload.attendeeCount : null,
    });

    traceOperation(
      "mobile.sync.page_merge",
      "sync.page_merge",
      () =>
        applyPulledAttendees(
          db,
          {
            accountId: scope.accountId,
            workspaceId: scope.workspaceId,
            eventId: scope.eventId,
            syncGeneration: generation,
            guestlistNamesById,
          },
          result.nodes,
        ),
      { count: result.nodes.length, phase: "pull" },
    );
    if (result.endCursor !== null) cursor = result.endCursor;
    // Page with endCursor, but persist resumeCursor: the server holds it behind
    // the page so a write that commits after this read — stamped before it — is
    // re-read rather than stepped over. Persisted per page so a killed app
    // resumes mid-drain. Null means an empty page, so keep the stored cursor.
    if (result.resumeCursor !== null) {
      saveEventSyncMeta(db, scope.workspaceId, scope.eventId, {
        changesCursor: result.resumeCursor,
        syncGeneration: generation,
      });
    }
    hasNextPage = result.hasNextPage && result.nodes.length > 0;
    emitInvalidation(`attendees:${scope.eventId}`);
  }

  if (startedFromBeginning) {
    sweepAbsentAttendees(db, {
      eventId: scope.eventId,
      syncGeneration: generation,
    });
    emitInvalidation(`attendees:${scope.eventId}`);
  }

  saveEventSyncMeta(db, scope.workspaceId, scope.eventId, {
    lastSyncAt: new Date().toISOString(),
    syncGeneration: generation,
    fullSnapshotGeneration: null,
    lastSyncErrorJson: null,
  });
  return true;
};

/** Refreshes the workspace's event overview + viewer permissions. */
export const runWorkspacePull = async (
  db: AppDb,
  transport: SyncTransport,
  scope: { accountId: string; workspaceId: string; workspaceSlug: string },
): Promise<boolean> => {
  const previousEventIds = listEventIdsForWorkspace(db, scope.workspaceId);
  const previousPermissions = new Map(
    previousEventIds.map((eventId) => [
      eventId,
      getEventPermissions(db, eventId),
    ]),
  );
  const nodes = await transport.fetchEventsOverview(scope.workspaceSlug);
  if (!isLocalDataOwnedBy(db, scope.accountId)) return false;
  upsertEventsOverview(
    db,
    { accountId: scope.accountId, workspaceId: scope.workspaceId },
    nodes,
  );
  emitInvalidation(`events:${scope.workspaceId}`);
  const currentEventIds = new Set(nodes.map((node) => node.id));
  for (const node of nodes) {
    reconcileProjectionPermissions(
      db,
      { workspaceId: scope.workspaceId, eventId: node.id },
      previousPermissions.get(node.id) ?? [],
      node.permissions,
    );
  }
  for (const eventId of previousEventIds) {
    if (!currentEventIds.has(eventId)) evictEventData(db, eventId);
  }

  const permissions = await transport.fetchWorkspacePermissions(
    scope.workspaceSlug,
  );
  if (!isLocalDataOwnedBy(db, scope.accountId)) return false;
  if (permissions) {
    saveWorkspacePermissions(
      db,
      permissions.workspaceId,
      permissions.permissions,
    );
    emitInvalidation("workspaces");
  }
  return true;
};
