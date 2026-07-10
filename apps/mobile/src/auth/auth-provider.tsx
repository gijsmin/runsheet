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
import { useClient } from "urql";
import {
  clearSession,
  hasSession,
  logoutSession,
  onAuthLost,
} from "@/auth/session-store";
import { MobileAppBootstrap } from "@/features/auth/graphql/operations";
import { fromCombinedError } from "@/lib/app-error";
import { devLog } from "@/lib/dev-log";
import { setAuthLostHandler } from "@/lib/urql-client";
import type { ResultOf } from "@/graphql";

type BootstrapData = ResultOf<typeof MobileAppBootstrap>;

export type MobileUser = BootstrapData["me"];
export type MobileMembership = BootstrapData["myWorkspaces"][number];

/**
 * `offlineLocal`: a stored session exists but the server is unreachable — the
 * user keeps access to locally synchronized data and is never logged out for
 * an expired access token while offline.
 */
export type AuthConnectivity = "online" | "offlineLocal";

export type AuthState =
  | { phase: "loading" }
  | { phase: "unauthenticated" }
  | {
      phase: "authenticated";
      connectivity: AuthConnectivity;
      user: MobileUser | null;
      memberships: readonly MobileMembership[] | null;
    };

type AuthContextValue = {
  state: AuthState;
  refetchBootstrap: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Registered by the local-first layer (phase 6) to hydrate/clear cached account data. */
export type AccountCacheBridge = {
  load: () => Promise<{
    user: MobileUser;
    memberships: readonly MobileMembership[];
  } | null>;
  save: (data: {
    user: MobileUser;
    memberships: readonly MobileMembership[];
  }) => Promise<void>;
};

let accountCacheBridge: AccountCacheBridge | null = null;

export const registerAccountCacheBridge = (
  bridge: AccountCacheBridge | null,
): void => {
  accountCacheBridge = bridge;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const client = useClient();
  const [state, setState] = useState<AuthState>({ phase: "loading" });
  const aliveRef = useRef(true);

  const runBootstrap = useCallback(async () => {
    const result = await client.query(MobileAppBootstrap, {}).toPromise();
    if (!aliveRef.current) return;

    if (result.data) {
      const user = result.data.me;
      const memberships = result.data.myWorkspaces;
      setState({
        phase: "authenticated",
        connectivity: "online",
        user,
        memberships,
      });
      await accountCacheBridge?.save({ user, memberships });
      return;
    }

    if (result.error) {
      const appError = fromCombinedError(result.error);
      if (appError.category === "unauthenticated") {
        // The auth exchange already tried a refresh and the server rejected
        // it — this is a confirmed dead session.
        await clearSession();
        setState({ phase: "unauthenticated" });
        return;
      }
      devLog("auth.bootstrap.offline", { category: appError.category });
      const cached = await accountCacheBridge?.load();
      if (!aliveRef.current) return;
      setState({
        phase: "authenticated",
        connectivity: "offlineLocal",
        user: cached?.user ?? null,
        memberships: cached?.memberships ?? null,
      });
    }
  }, [client]);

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
    await logoutSession();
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
