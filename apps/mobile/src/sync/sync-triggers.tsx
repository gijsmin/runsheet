import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { isDeviceOnline, onConnectivityChange } from "@/lib/connectivity";
import { getUrqlClient } from "@/lib/urql-client";
import { clearBackoffs } from "./outbox-repository";
import { runPush } from "./push-runner";
import { createPushTransport } from "./push-transport";
import {
  configureSyncCoordinator,
  registerPushRunner,
  runSync,
  type SyncReason,
} from "./sync-coordinator";
import { updateSyncStatus } from "./sync-status-store";
import { createSyncTransport } from "./sync-transport";

/**
 * Wires the sync coordinator to its runtime triggers: login/bootstrap,
 * workspace change, event change, app foregrounding, and connectivity
 * restoration. Mounted once inside the provider tree; renders nothing.
 * Manual pull-to-refresh and outbox appends call runSync directly.
 */
export const SyncTriggers = () => {
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const online =
    state.phase === "authenticated" && state.connectivity === "online";
  const workspaceId = workspace?.id ?? null;
  const workspaceSlug = workspace?.slug ?? null;
  const eventId = activeEvent?.id ?? null;

  const scopeRef = useRef<{
    accountId: string;
    workspaceId: string;
    workspaceSlug: string;
    eventId: string | null;
  } | null>(null);
  scopeRef.current =
    accountId && workspaceId && workspaceSlug
      ? { accountId, workspaceId, workspaceSlug, eventId }
      : null;

  const trigger = (reason: SyncReason) => {
    const scope = scopeRef.current;
    if (scope) void runSync(scope, reason);
  };
  const triggerRef = useRef(trigger);
  triggerRef.current = trigger;

  useEffect(() => {
    configureSyncCoordinator({
      db: getDb(),
      transport: createSyncTransport(getUrqlClient),
    });
    const pushTransport = createPushTransport(getUrqlClient);
    registerPushRunner(async (db) => {
      await runPush(db, pushTransport);
    });
    return () => {
      configureSyncCoordinator(null);
      registerPushRunner(null);
    };
  }, []);

  // Login (or session restore while online) + workspace/event context changes.
  useEffect(() => {
    if (online && workspaceId) {
      triggerRef.current(eventId ? "event-change" : "workspace-change");
    }
  }, [online, workspaceId, eventId]);

  // App returns to the foreground.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") triggerRef.current("foreground");
    });
    return () => subscription.remove();
  }, []);

  // Connectivity restored (also keeps the status banner's flag current).
  useEffect(() => {
    void isDeviceOnline().then((connected) =>
      updateSyncStatus({ deviceOnline: connected }),
    );
    return onConnectivityChange((connected) => {
      updateSyncStatus({ deviceOnline: connected });
      if (connected) {
        // Scheduled backoffs are network-shaped waits; a fresh connection
        // makes everything due immediately.
        clearBackoffs(getDb());
        triggerRef.current("connectivity-restored");
      }
    });
  }, []);

  return null;
};
