import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  clearSession,
  getSessionUserId,
  hasSession,
  logoutSession,
  onAuthLost,
} from "@/auth/session-store";
import { SessionBootstrap } from "@/features/auth/graphql/operations";
import type { ResultOf } from "@/graphql";
import { fromCombinedError } from "@/lib/app-error";
import { devLog } from "@/lib/dev-log";
import {
  getUrqlClient,
  resetUrqlClient,
  setAuthLostHandler,
} from "@/lib/urql-client";
import { traceOperation } from "@/observability/tracing";

type BootstrapData = ResultOf<typeof SessionBootstrap>;

export type AuthUser = BootstrapData["me"];
export type AuthMembership = BootstrapData["myWorkspaces"][number];

/**
 * `offlineLocal`: a stored session exists but the server is unreachable — the
 * user keeps access to locally synchronized data and is never logged out for
 * an expired access token while offline.
 */
type AuthConnectivity = "online" | "offlineLocal";

export type AuthState =
  | { phase: "loading" }
  | { phase: "unauthenticated" }
  | {
      phase: "authenticated";
      connectivity: AuthConnectivity;
      user: AuthUser | null;
      memberships: readonly AuthMembership[] | null;
    };

type AuthContextValue = {
  state: AuthState;
  refetchBootstrap: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Registered by the local-first layer (phase 6) to hydrate/clear cached account data. */
export type AccountCacheBridge = {
  load: (userId: string) => Promise<{
    user: AuthUser;
    memberships: readonly AuthMembership[];
  } | null>;
  save: (data: {
    user: AuthUser;
    memberships: readonly AuthMembership[];
  }) => Promise<void>;
};

let accountCacheBridge: AccountCacheBridge | null = null;

export const registerAccountCacheBridge = (
  bridge: AccountCacheBridge | null,
): void => {
  accountCacheBridge = bridge;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<AuthState>({ phase: "loading" });
  const aliveRef = useRef(true);
  const bootstrapGeneration = useRef(0);

  const runBootstrap = useCallback(async () => {
    const generation = bootstrapGeneration.current + 1;
    bootstrapGeneration.current = generation;
    const result = await traceOperation(
      "mobile.bootstrap",
      "auth.bootstrap",
      () =>
        getUrqlClient()
          .query(SessionBootstrap, {}, { requestPolicy: "network-only" })
          .toPromise(),
    );
    if (!aliveRef.current || bootstrapGeneration.current !== generation) return;

    if (result.data) {
      const user = result.data.me;
      const memberships = result.data.myWorkspaces;
      await accountCacheBridge?.save({ user, memberships });
      if (!aliveRef.current || bootstrapGeneration.current !== generation)
        return;
      setState({
        phase: "authenticated",
        connectivity: "online",
        user,
        memberships,
      });
      return;
    }

    if (result.error) {
      const appError = fromCombinedError(result.error);
      if (appError.category === "unauthenticated") {
        // The auth exchange already tried a refresh and the server rejected
        // it — this is a confirmed dead session.
        await clearSession();
        if (bootstrapGeneration.current !== generation) return;
        setState({ phase: "unauthenticated" });
        return;
      }
      devLog("auth.bootstrap.offline", { category: appError.category });
      const sessionUserId = getSessionUserId();
      const cached = sessionUserId
        ? await accountCacheBridge?.load(sessionUserId)
        : null;
      if (!aliveRef.current || bootstrapGeneration.current !== generation)
        return;
      setState({
        phase: "authenticated",
        connectivity: "offlineLocal",
        user: cached?.user ?? null,
        memberships: cached?.memberships ?? null,
      });
    }
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    const boot = async () => {
      if (!hasSession()) {
        setState({ phase: "unauthenticated" });
        return;
      }
      await runBootstrap();
    };
    void boot();
    return () => {
      aliveRef.current = false;
    };
  }, [runBootstrap]);

  useEffect(() => {
    const handleAuthLost = () => {
      bootstrapGeneration.current += 1;
      if (aliveRef.current) setState({ phase: "unauthenticated" });
    };
    setAuthLostHandler(handleAuthLost);
    const unsubscribe = onAuthLost(handleAuthLost);
    return () => {
      setAuthLostHandler(null);
      unsubscribe();
    };
  }, []);

  const logout = useCallback(async () => {
    bootstrapGeneration.current += 1;
    await logoutSession();
    resetUrqlClient();
    if (aliveRef.current) setState({ phase: "unauthenticated" });
  }, []);

  const value = useMemo(
    () => ({ state, refetchBootstrap: runBootstrap, logout }),
    [state, runBootstrap, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
};
