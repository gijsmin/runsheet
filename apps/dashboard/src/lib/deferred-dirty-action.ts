import { useCallback, useState } from "react";

export type DeferredDirtyActionDecision<Action> =
  | { kind: "ignore" }
  | { action: Action; kind: "defer" }
  | { action: Action; kind: "run" };

export const getDeferredDirtyActionDecision = <Action>({
  action,
  shouldDefer,
  shouldIgnore,
}: {
  action: Action;
  shouldDefer: (action: Action) => boolean;
  shouldIgnore?: (action: Action) => boolean;
}): DeferredDirtyActionDecision<Action> => {
  if (shouldIgnore?.(action)) return { kind: "ignore" };
  if (shouldDefer(action)) return { action, kind: "defer" };
  return { action, kind: "run" };
};

export const useDeferredDirtyAction = <Action>({
  runAction,
  shouldDefer,
  shouldIgnore,
}: {
  runAction: (action: Action) => Promise<void> | void;
  shouldDefer: (action: Action) => boolean;
  shouldIgnore?: (action: Action) => boolean;
}) => {
  const [pendingAction, setPendingAction] = useState<Action | null>(null);

  const requestAction = useCallback(
    (action: Action): void => {
      const decision = getDeferredDirtyActionDecision({
        action,
        shouldDefer,
        ...(shouldIgnore ? { shouldIgnore } : {}),
      });

      if (decision.kind === "ignore") return;
      if (decision.kind === "defer") {
        setPendingAction(decision.action);
        return;
      }
      void runAction(decision.action);
    },
    [runAction, shouldDefer, shouldIgnore],
  );

  const cancelPendingAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  const confirmPendingAction = useCallback(() => {
    const action = pendingAction;
    setPendingAction(null);
    if (action) void runAction(action);
  }, [pendingAction, runAction]);

  const handlePendingOpenChange = useCallback((open: boolean) => {
    if (!open) setPendingAction(null);
  }, []);

  return {
    cancelPendingAction,
    confirmPendingAction,
    handlePendingOpenChange,
    pendingAction,
    pendingActionOpen: pendingAction !== null,
    requestAction,
  };
};
