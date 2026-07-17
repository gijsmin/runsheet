import type { AppDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import {
  evictEventData,
  evictWorkspaceData,
  isLocalDataOwnedBy,
} from "@/db/maintenance";
import { saveEventSyncMeta } from "@/features/events/repositories/event-repository";
import { fromFetchFailure, isAppError } from "@/lib/app-error";
import { isDeviceOnline } from "@/lib/connectivity";
import { devLog } from "@/lib/dev-log";
import { traceOperation } from "@/observability/tracing";
import { runPull, runWorkspacePull } from "./pull-runner";
import { getSyncStatus, updateSyncStatus } from "./sync-status-store";
import type { SyncTransport } from "./sync-transport.types";

export type SyncScope = {
  accountId: string;
  workspaceId: string;
  workspaceSlug: string;
  /** Event to synchronize; null syncs only the workspace overview. */
  eventId: string | null;
};

export type SyncReason =
  | "login"
  | "workspace-change"
  | "event-change"
  | "foreground"
  | "connectivity-restored"
  | "manual"
  | "outbox-append"
  | "retry";

/**
 * Registered by the write path (phase 8): drains the outbox before pulling.
 * `stoppedEarly` means the drain halted so this pull could land first, and the
 * rest of the queue still needs a pass.
 */
export type PushRunner = (
  db: AppDb,
  scope: SyncScope,
) => Promise<{ stoppedEarly: boolean }>;

let pushRunner: PushRunner | null = null;
export const registerPushRunner = (runner: PushRunner | null): void => {
  pushRunner = runner;
};

type CoordinatorDeps = {
  db: AppDb;
  transport: SyncTransport;
};

let deps: CoordinatorDeps | null = null;
export const configureSyncCoordinator = (
  next: CoordinatorDeps | null,
): void => {
  deps = next;
};

const scopeKey = (scope: SyncScope) =>
  `${scope.accountId}:${scope.workspaceId}:${scope.eventId ?? ""}`;

const running = new Map<string, Promise<void>>();
const rerunQueued = new Set<string>();

/**
 * Single-flight per (workspace, event): concurrent triggers share the active
 * run; a trigger during a run queues exactly one trailing rerun. Order within
 * a run: push (local intent first) → pull → reconcile happens inside the
 * pull's per-page transactions.
 */
export const runSync = (
  scope: SyncScope,
  reason: SyncReason,
): Promise<void> => {
  const key = scopeKey(scope);
  const active = running.get(key);
  if (active) {
    rerunQueued.add(key);
    return active;
  }

  devLog("sync.run", { reason });
  const run = traceOperation("mobile.sync", "sync.run", () =>
    executeSync(scope),
  )
    .catch(() => {
      // runSync never rejects: failures land in the status store and the
      // per-scope error column; callers (pull-to-refresh etc.) just settle.
      devLog("sync.failed", {});
    })
    .finally(() => {
      running.delete(key);
      if (rerunQueued.delete(key)) {
        void runSync(scope, "retry");
      }
    });
  running.set(key, run);
  return run;
};

const executeSync = async (scope: SyncScope): Promise<void> => {
  if (!deps) return;
  const { db, transport } = deps;
  if (!isLocalDataOwnedBy(db, scope.accountId)) return;

  // Nothing dispatches while the interface is down — non-idempotent-looking
  // sends never race a dead network, and the banner flips to Offline.
  const online = await isDeviceOnline();
  if (!isLocalDataOwnedBy(db, scope.accountId)) return;
  updateSyncStatus({ deviceOnline: online });
  if (!online) return;

  let pushStoppedEarly = false;
  try {
    if (pushRunner) {
      updateSyncStatus({ phase: "pushing" });
      pushStoppedEarly = (await pushRunner(db, scope)).stoppedEarly;
      if (!isLocalDataOwnedBy(db, scope.accountId)) return;
    }

    updateSyncStatus({ phase: "pulling", progress: null });
    let workspacePulled: boolean;
    try {
      workspacePulled = await runWorkspacePull(db, transport, {
        accountId: scope.accountId,
        workspaceId: scope.workspaceId,
        workspaceSlug: scope.workspaceSlug,
      });
    } catch (cause) {
      const appError = isAppError(cause) ? cause : fromFetchFailure(cause);
      if (appError.category === "forbidden") {
        evictWorkspaceData(db, scope.workspaceId);
        emitInvalidation("workspaces", `events:${scope.workspaceId}`, "outbox");
        if (scope.eventId !== null) {
          emitInvalidation(`attendees:${scope.eventId}`);
        }
      }
      throw appError;
    }
    if (!workspacePulled || !isLocalDataOwnedBy(db, scope.accountId)) return;

    if (scope.eventId !== null) {
      const eventId = scope.eventId;
      let eventPulled: boolean;
      try {
        eventPulled = await runPull(
          db,
          transport,
          {
            accountId: scope.accountId,
            workspaceId: scope.workspaceId,
            eventId,
          },
          (progress) => updateSyncStatus({ progress }),
        );
      } catch (cause) {
        const appError = isAppError(cause) ? cause : fromFetchFailure(cause);
        if (appError.category === "forbidden") {
          evictEventData(db, eventId);
          emitInvalidation(
            `events:${scope.workspaceId}`,
            `attendees:${eventId}`,
            "outbox",
          );
        }
        throw appError;
      }
      if (!eventPulled) {
        if (isLocalDataOwnedBy(db, scope.accountId)) {
          updateSyncStatus({ phase: "idle", progress: null });
        }
        return;
      }
    }

    // The push stopped so this pull could merge another device's fields first.
    // Those are in now, so the rest of the queue gets its pass — via the same
    // trailing rerun a concurrent trigger would have queued.
    if (pushStoppedEarly) rerunQueued.add(scopeKey(scope));

    updateSyncStatus({
      phase: "idle",
      progress: null,
      lastSyncAt: new Date().toISOString(),
      lastError: null,
      apiReachable: true,
    });
  } catch (cause) {
    const appError = isAppError(cause) ? cause : fromFetchFailure(cause);
    if (
      appError.category !== "forbidden" &&
      scope.eventId !== null &&
      isLocalDataOwnedBy(db, scope.accountId)
    ) {
      saveEventSyncMeta(db, scope.workspaceId, scope.eventId, {
        lastSyncErrorJson: JSON.stringify({
          category: appError.category,
          message: appError.message,
        }),
      });
    }
    if (!isLocalDataOwnedBy(db, scope.accountId)) return;
    updateSyncStatus({
      phase: "idle",
      progress: null,
      lastError: { category: appError.category, message: appError.message },
      apiReachable:
        appError.category !== "offline" && appError.category !== "timeout"
          ? getSyncStatus().apiReachable
          : false,
    });
    throw appError;
  }
};
