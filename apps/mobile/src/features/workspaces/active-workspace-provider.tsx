import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { type MobileMembership, useAuth } from "@/auth/auth-provider";
import { KV_KEYS, kv } from "@/lib/kv";
import { resetUrqlClient } from "@/lib/urql-client";

export type ActiveWorkspace = { id: string; slug: string; name: string };

type ActiveWorkspaceContextValue = {
  workspace: ActiveWorkspace | null;
  memberships: readonly MobileMembership[] | null;
  setActiveWorkspace: (workspace: ActiveWorkspace) => void;
  clearActiveWorkspace: () => void;
};

const ActiveWorkspaceContext =
  createContext<ActiveWorkspaceContextValue | null>(null);

type PersistedWorkspace = { id: string; slug: string; name: string };

const readPersisted = (): PersistedWorkspace | null => {
  const raw = kv.get(KV_KEYS.activeWorkspace);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    if (
      typeof parsed.id === "string" &&
      typeof parsed.slug === "string" &&
      typeof parsed.name === "string"
    ) {
      return parsed as PersistedWorkspace;
    }
  } catch {
    // Corrupt value — fall through to cleared state.
  }
  return null;
};

const isSelectableMembership = (membership: MobileMembership): boolean =>
  membership.status === "ACTIVE" && membership.workspace.deactivatedAt === null;

export const toSelectableWorkspaces = (
  memberships: readonly MobileMembership[],
): ActiveWorkspace[] =>
  memberships.filter(isSelectableMembership).map((membership) => ({
    id: membership.workspace.id,
    slug: membership.workspace.slug,
    name: membership.workspace.name,
  }));

export const ActiveWorkspaceProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { state } = useAuth();
  const [workspace, setWorkspace] = useState<ActiveWorkspace | null>(
    readPersisted,
  );

  const memberships =
    state.phase === "authenticated" ? state.memberships : null;

  // Validate the persisted selection whenever fresh memberships arrive:
  // revoked access clears the selection; a single workspace auto-selects.
  useEffect(() => {
    if (!memberships) return;
    const selectable = toSelectableWorkspaces(memberships);
    setWorkspace((currentSelection) => {
      if (
        currentSelection &&
        selectable.some((candidate) => candidate.id === currentSelection.id)
      ) {
        return currentSelection;
      }
      if (currentSelection) kv.remove(KV_KEYS.activeWorkspace);
      const [only] = selectable;
      if (selectable.length === 1 && only) {
        kv.set(KV_KEYS.activeWorkspace, JSON.stringify(only));
        return only;
      }
      return null;
    });
  }, [memberships]);

  // Signing out drops the in-memory selection (the persisted value is cleared
  // by the logout flow so a same-user re-login can restore it deliberately).
  useEffect(() => {
    if (state.phase === "unauthenticated") setWorkspace(null);
  }, [state.phase]);

  const setActiveWorkspace = useCallback((next: ActiveWorkspace) => {
    kv.set(KV_KEYS.activeWorkspace, JSON.stringify(next));
    setWorkspace((previous) => {
      if (previous && previous.id !== next.id) {
        // No cached query data may leak across workspaces.
        resetUrqlClient();
      }
      return next;
    });
  }, []);

  const clearActiveWorkspace = useCallback(() => {
    kv.remove(KV_KEYS.activeWorkspace);
    setWorkspace(null);
  }, []);

  const value = useMemo(
    () => ({
      workspace,
      memberships,
      setActiveWorkspace,
      clearActiveWorkspace,
    }),
    [workspace, memberships, setActiveWorkspace, clearActiveWorkspace],
  );

  return (
    <ActiveWorkspaceContext.Provider value={value}>
      {children}
    </ActiveWorkspaceContext.Provider>
  );
};

export const useActiveWorkspace = (): ActiveWorkspaceContextValue => {
  const value = useContext(ActiveWorkspaceContext);
  if (!value) {
    throw new Error(
      "useActiveWorkspace must be used inside ActiveWorkspaceProvider",
    );
  }
  return value;
};
