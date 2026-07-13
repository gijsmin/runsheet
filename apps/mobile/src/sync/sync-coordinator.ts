import type { AppDb } from "@/db/client";
import { evictEventData } from "@/db/maintenance";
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

/** Registered by the write path (phase 8): drains the outbox before pulling. */
export type PushRunner = (db: AppDb, scope: SyncScope) => Promise<void>;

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
  `${scope.workspaceId}:${scope.eventId ?? ""}`;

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

  // Nothing dispatches while the interface is down — non-idempotent-looking
  // sends never race a dead network, and the banner flips to Offline.
  const online = await isDeviceOnline();
  updateSyncStatus({ deviceOnline: online });
  if (!online) return;

  try {
    if (pushRunner) {
      updateSyncStatus({ phase: "pushing" });
      await pushRunner(db, scope);
    }

    updateSyncStatus({ phase: "pulling", progress: null });
    await runWorkspacePull(db, transport, {
      accountId: scope.accountId,
      workspaceId: scope.workspaceId,
      workspaceSlug: scope.workspaceSlug,
    });

    if (scope.eventId !== null) {
      const eventId = scope.eventId;
      await runPull(
        db,
        transport,
        {
          accountId: scope.accountId,
          workspaceId: scope.workspaceId,
          eventId,
        },
        (progress) => updateSyncStatus({ progress }),
      );
    }

    updateSyncStatus({
      phase: "idle",
      progress: null,
      lastSyncAt: new Date().toISOString(),
      lastError: null,
      apiReachable: true,
    });
  } catch (cause) {
    const appError = isAppError(cause) ? cause : fromFetchFailure(cause);
    if (appError.category === "forbidden" && scope.eventId !== null) {
      evictEventData(db, scope.eventId);
    }
    if (scope.eventId !== null) {
      saveEventSyncMeta(db, scope.workspaceId, scope.eventId, {
        lastSyncErrorJson: JSON.stringify({
          category: appError.category,
          message: appError.message,
        }),
      });
    }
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
