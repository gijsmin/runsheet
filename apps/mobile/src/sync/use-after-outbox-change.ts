import { useCallback } from "react";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import {
  isCurrentOutboxScope,
  type OutboxActionScope,
} from "./outbox-action-scope";
import { refreshOutboxCounts } from "./push-runner";
import { runSync, type SyncReason } from "./sync-coordinator";

export type { OutboxActionScope } from "./outbox-action-scope";

/** Refreshes outbox state and delivers only inside the still-active scope. */
export const useAfterOutboxChange = (
  scope: OutboxActionScope | null,
  reason: SyncReason = "outbox-append",
) => {
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();
  const user = state.phase === "authenticated" ? state.user : null;
  const current =
    user && workspace && activeEvent
      ? {
          accountId: user.id,
          workspaceId: workspace.id,
          eventId: activeEvent.id,
        }
      : null;
  const isCurrentScope = isCurrentOutboxScope(scope, current);

  const afterOutboxChange = useCallback(
    (syncNow = true) => {
      if (!scope || !isCurrentScope || !workspace) return;
      refreshOutboxCounts(getDb());
      emitInvalidation(`attendees:${scope.eventId}`, "outbox");
      if (!syncNow) return;
      void runSync(
        {
          accountId: scope.accountId,
          workspaceId: scope.workspaceId,
          workspaceSlug: workspace.slug,
          eventId: scope.eventId,
        },
        reason,
      );
    },
    [scope, isCurrentScope, workspace, reason],
  );

  return { afterOutboxChange, isCurrentScope };
};
