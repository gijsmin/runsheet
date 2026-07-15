import * as SecureStore from "expo-secure-store";
import { z } from "zod";
import {
  AppError,
  fromFetchFailure,
  fromRestResponse,
  localDbFailure,
} from "@/lib/app-error";
import { devLog } from "@/lib/dev-log";
import { env } from "@/lib/env";

/**
 * The only module that stores auth credentials in SecureStore. Owns the native
 * session lifecycle: restore, login, single-flight refresh with rotation-safe
 * persistence, and logout. The access token lives in memory during operation;
 * the persisted blob exists solely so a restart can restore the session.
 */

const SESSION_KEY = "runsheet.session.v1";
const SESSION_TOMBSTONE = JSON.stringify({ state: "signed-out", version: 1 });
/** Refresh slightly before real expiry so in-flight requests don't race it. */
const ACCESS_EXPIRY_SKEW_MS = 30_000;
const REQUEST_TIMEOUT_MS = 15_000;

const storedSessionSchema = z
  .object({
    userId: z.string().min(1),
    accessToken: z.string().min(1),
    accessTokenExpiresAt: z.iso.datetime(),
    refreshToken: z.string().min(1),
    refreshTokenExpiresAt: z.iso.datetime(),
    sessionId: z.uuid(),
  })
  .strict();

type StoredSession = z.infer<typeof storedSessionSchema>;

export type RefreshOutcome = "ok" | "unauthenticated" | "network";

let current: StoredSession | null = null;
let sessionGeneration = 0;
let refreshInFlight: {
  generation: number;
  promise: Promise<RefreshOutcome>;
} | null = null;
let sessionMutationTail: Promise<void> = Promise.resolve();
const authLostListeners = new Set<() => void>();

const serializeSessionMutation = <Result>(
  mutation: () => Promise<Result>,
): Promise<Result> => {
  const result = sessionMutationTail.then(mutation);
  sessionMutationTail = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
};

const parseStoredSession = (raw: string): StoredSession | null => {
  try {
    const parsed = storedSessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

export const restoreSession = (): Promise<void> =>
  serializeSessionMutation(async () => {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    const restored =
      raw && raw !== SESSION_TOMBSTONE ? parseStoredSession(raw) : null;
    current = restored;
    sessionGeneration += 1;
    if (raw && !restored) {
      try {
        await SecureStore.deleteItemAsync(SESSION_KEY);
      } catch {
        // A tombstone or corrupt blob is already fail-closed. Retry cleanup on
        // the next restore instead of letting old credentials become current.
        devLog("session.cleanup.pending", {});
      }
    }
    devLog("session.restore", { present: current !== null });
  });

export const hasSession = (): boolean => current !== null;

export const getAccessToken = (): string | null => current?.accessToken ?? null;

export const getSessionUserId = (): string | null => current?.userId ?? null;

export const isAccessTokenExpired = (): boolean => {
  if (!current) return true;
  const expiresAt = Date.parse(current.accessTokenExpiresAt);
  return Number.isNaN(expiresAt)
    ? true
    : expiresAt - ACCESS_EXPIRY_SKEW_MS <= Date.now();
};

/** Persists the session before returning — callers may rely on the new refresh token surviving a crash. */
type SessionIdentity = { generation: number; sessionId: string };

const isCurrentSession = ({
  generation,
  sessionId,
}: SessionIdentity): boolean =>
  sessionGeneration === generation && current?.sessionId === sessionId;

const setSession = (
  session: StoredSession,
  expected?: SessionIdentity,
): Promise<boolean> =>
  serializeSessionMutation(async () => {
    if (expected && !isCurrentSession(expected)) return false;
    try {
      await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } catch (cause) {
      throw localDbFailure("The secure session could not be saved", cause);
    }
    sessionGeneration += 1;
    current = session;
    return true;
  });

export const clearSession = (expected?: SessionIdentity): Promise<boolean> =>
  serializeSessionMutation(async () => {
    if (expected && !isCurrentSession(expected)) return false;
    let tombstoned = false;
    try {
      await SecureStore.setItemAsync(SESSION_KEY, SESSION_TOMBSTONE, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      tombstoned = true;
    } catch {
      // SecureStore may reject writes while still allowing deletion. Deletion
      // is an equally durable signed-out state, so use it as the fallback.
      try {
        await SecureStore.deleteItemAsync(SESSION_KEY);
      } catch (cause) {
        sessionGeneration += 1;
        current = null;
        throw localDbFailure("The secure session could not be removed", cause);
      }
    }
    sessionGeneration += 1;
    current = null;
    if (tombstoned) {
      try {
        await SecureStore.deleteItemAsync(SESSION_KEY);
      } catch {
        // The raw credentials are already gone. Restore rejects the tombstone
        // and retries this cleanup without resurrecting the session.
        devLog("session.cleanup.pending", {});
      }
    }
    return true;
  });

export const onAuthLost = (listener: () => void): (() => void) => {
  authLostListeners.add(listener);
  return () => authLostListeners.delete(listener);
};

const emitAuthLost = (): void => {
  for (const listener of authLostListeners) listener();
};

const postJson = async (
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
};

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const parseServerSession = (body: unknown): StoredSession => {
  const parsed = storedSessionSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError({
      category: "serverFailure",
      message: "The server returned an invalid session",
    });
  }
  return parsed.data;
};

/** Exchanges credentials for a native session. Throws AppError on failure. */
export const loginWithPassword = async (args: {
  email: string;
  password: string;
  deviceName?: string;
}): Promise<void> => {
  let response: Response;
  try {
    response = await postJson(env.mobileLoginUrl, {
      email: args.email,
      password: args.password,
      ...(args.deviceName ? { deviceName: args.deviceName } : {}),
    });
  } catch (cause) {
    throw fromFetchFailure(cause);
  }
  const body = await readJson(response);
  if (!response.ok) {
    throw fromRestResponse(response.status, body);
  }
  await setSession(parseServerSession(body));
  devLog("session.login", {});
};

/**
 * Single-flight refresh. Clears the session ONLY when the server confirms the
 * refresh token is invalid (401/403); network failures keep the session so an
 * offline device stays locally authenticated.
 */
export const refreshSession = (): Promise<RefreshOutcome> => {
  const session = current;
  if (!session) return Promise.resolve("unauthenticated");
  const generation = sessionGeneration;
  if (refreshInFlight?.generation === generation) {
    return refreshInFlight.promise;
  }
  const promise = performRefresh(session, generation).finally(() => {
    if (refreshInFlight?.promise === promise) refreshInFlight = null;
  });
  refreshInFlight = { generation, promise };
  return promise;
};

const staleRefreshOutcome = (): RefreshOutcome =>
  current ? "ok" : "unauthenticated";

const performRefresh = async (
  session: StoredSession,
  generation: number,
): Promise<RefreshOutcome> => {
  const identity = { generation, sessionId: session.sessionId };

  let response: Response;
  try {
    response = await postJson(env.mobileRefreshUrl, {
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
    });
  } catch {
    devLog("session.refresh.network", {});
    return "network";
  }

  if (response.ok) {
    const body = await readJson(response);
    if (!isCurrentSession(identity)) return staleRefreshOutcome();
    try {
      const applied = await setSession(parseServerSession(body), identity);
      if (!applied) return staleRefreshOutcome();
    } catch (cause) {
      if (!isCurrentSession(identity)) return staleRefreshOutcome();
      // The server may already have invalidated the previous refresh token.
      // Keeping it would create a misleading half-authenticated state.
      try {
        const cleared = await clearSession(identity);
        if (cleared) emitAuthLost();
      } catch {
        // Memory is already fail-closed; boot validation retries deletion.
      }
      devLog("session.refresh.persistence_failed", {
        category: cause instanceof AppError ? cause.category : "unknown",
      });
      return staleRefreshOutcome();
    }
    devLog("session.refresh.ok", {});
    return "ok";
  }

  if (response.status === 401 || response.status === 403) {
    if (!isCurrentSession(identity)) return staleRefreshOutcome();
    devLog("session.refresh.rejected", { status: response.status });
    const cleared = await clearSession(identity);
    if (cleared) emitAuthLost();
    return staleRefreshOutcome();
  }

  devLog("session.refresh.retryable", { status: response.status });
  return "network";
};

/**
 * Logs out: best-effort server revocation (offline logout must still work),
 * then clears the persisted session. Callers handle app-state cleanup.
 */
export const logoutSession = async (): Promise<void> => {
  const token = current?.accessToken;
  if (token) {
    try {
      await postJson(
        env.mobileLogoutUrl,
        {},
        {
          authorization: `Bearer ${token}`,
        },
      );
    } catch {
      devLog("session.logout.offline", {});
    }
  }
  await clearSession();
};
