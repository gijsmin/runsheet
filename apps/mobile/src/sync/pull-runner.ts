import type { AppDb } from "@/db/client";
import { saveWorkspacePermissions } from "@/db/account-cache";
import { emitInvalidation } from "@/db/invalidation";
import {
  applyPulledAttendees,
  sweepAbsentAttendees,
} from "@/features/attendees/repositories/attendee-repository";
import {
  getEventSyncMeta,
  saveEventSyncMeta,
  upsertEventScope,
  upsertEventsOverview,
} from "@/features/events/repositories/event-repository";
import type { SyncTransport } from "./sync-transport.types";

const PAGE_SIZE = 100;

export type PullProgress = { page: number; totalCount: number | null };

export type PullScope = {
  accountId: string;
  workspaceId: string;
  eventId: string;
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
): Promise<void> => {
  const scopePayload = await transport.fetchEventScope(scope.eventId);
  upsertEventScope(
    db,
    { accountId: scope.accountId, workspaceId: scope.workspaceId },
    scopePayload.event,
    scopePayload.guestlists,
  );
  emitInvalidation(`events:${scope.workspaceId}`);

  const guestlistNamesById = new Map(
    scopePayload.guestlists.map((guestlist) => [guestlist.id, guestlist.name]),
  );

  const meta = getEventSyncMeta(db, scope.workspaceId, scope.eventId);
  const startedFromBeginning = meta.changesCursor === null;
  const generation = meta.syncGeneration + 1;

  let cursor = meta.changesCursor;
  let page = 0;
  let hasNextPage = true;
  while (hasNextPage) {
    const result = await transport.fetchEventChanges(
      scope.eventId,
      cursor,
      PAGE_SIZE,
    );
    page += 1;
    onProgress?.({
      page,
      totalCount: startedFromBeginning ? scopePayload.attendeeCount : null,
    });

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
    );
    if (result.endCursor !== null) {
      cursor = result.endCursor;
      // Persist per page so a killed app resumes mid-drain.
      saveEventSyncMeta(db, scope.workspaceId, scope.eventId, {
        changesCursor: cursor,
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
    lastSyncErrorJson: null,
  });
};

/** Refreshes the workspace's event overview + viewer permissions. */
export const runWorkspacePull = async (
  db: AppDb,
  transport: SyncTransport,
  scope: { accountId: string; workspaceId: string; workspaceSlug: string },
): Promise<void> => {
  const nodes = await transport.fetchEventsOverview(scope.workspaceSlug);
  upsertEventsOverview(
    db,
    { accountId: scope.accountId, workspaceId: scope.workspaceId },
    nodes,
  );
  emitInvalidation(`events:${scope.workspaceId}`);

  const permissions = await transport.fetchWorkspacePermissions(
    scope.workspaceSlug,
  );
  if (permissions) {
    saveWorkspacePermissions(
      db,
      permissions.workspaceId,
      permissions.permissions,
    );
    emitInvalidation("workspaces");
  }
};
