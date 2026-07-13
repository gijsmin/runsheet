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
 * The only module that touches SecureStore. Owns the native session lifecycle:
 * restore, login, single-flight refresh with rotation-safe persistence, and
 * logout. The access token lives in memory during operation; the persisted
 * blob exists solely so a restart can restore the session.
 */

const SESSION_KEY = "runsheet.session.v1";
/** Refresh slightly before real expiry so in-flight requests don't race it. */
const ACCESS_EXPIRY_SKEW_MS = 30_000;
const REQUEST_TIMEOUT_MS = 15_000;

const storedSessionSchema = z
  .object({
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
let refreshInFlight: Promise<RefreshOutcome> | null = null;
const authLostListeners = new Set<() => void>();

const parseStoredSession = (raw: string): StoredSession | null => {
  try {
    const parsed = storedSessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

export const restoreSession = async (): Promise<void> => {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  current = raw ? parseStoredSession(raw) : null;
  if (raw && !current) await SecureStore.deleteItemAsync(SESSION_KEY);
  devLog("session.restore", { present: current !== null });
};

export const hasSession = (): boolean => current !== null;

export const getAccessToken = (): string | null => current?.accessToken ?? null;

export const isAccessTokenExpired = (): boolean => {
  if (!current) return true;
  const expiresAt = Date.parse(current.accessTokenExpiresAt);
  return Number.isNaN(expiresAt)
    ? true
    : expiresAt - ACCESS_EXPIRY_SKEW_MS <= Date.now();
};

/** Persists the session before returning — callers may rely on the new refresh token surviving a crash. */
const setSession = async (session: StoredSession): Promise<void> => {
  try {
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    current = session;
  } catch (cause) {
    throw localDbFailure("The secure session could not be saved", cause);
  }
};

export const clearSession = async (): Promise<void> => {
  current = null;
  await SecureStore.deleteItemAsync(SESSION_KEY);
};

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
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = performRefresh().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
};

const performRefresh = async (): Promise<RefreshOutcome> => {
  const session = current;
  if (!session) return "unauthenticated";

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
    try {
      await setSession(parseServerSession(body));
    } catch (cause) {
      // The server may already have invalidated the previous refresh token.
      // Keeping it would create a misleading half-authenticated state.
      current = null;
      try {
        await SecureStore.deleteItemAsync(SESSION_KEY);
      } catch {
        // Memory is already fail-closed; boot validation quarantines any blob.
      }
      devLog("session.refresh.persistence_failed", {
        category: cause instanceof AppError ? cause.category : "unknown",
      });
      emitAuthLost();
      return "unauthenticated";
    }
    devLog("session.refresh.ok", {});
    return "ok";
  }

  if (response.status === 401 || response.status === 403) {
    devLog("session.refresh.rejected", { status: response.status });
    await clearSession();
    emitAuthLost();
    return "unauthenticated";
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
