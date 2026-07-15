import { beforeEach, describe, expect, it, vi } from "vitest";

const secureStore = new Map<string, string>();
const setItemCalls: Array<{ key: string; value: string }> = [];
let failSecureStoreWrites = false;
let failSecureStoreDeletes = false;
let pauseNextSecureStoreWrite = false;
let secureStoreWriteStarted: (() => void) | null = null;
let resumeSecureStoreWrite: (() => void) | null = null;

vi.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: "WHEN_UNLOCKED_THIS_DEVICE_ONLY",
  getItemAsync: async (key: string) => secureStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    if (failSecureStoreWrites) throw new Error("secure store unavailable");
    if (pauseNextSecureStoreWrite) {
      pauseNextSecureStoreWrite = false;
      secureStoreWriteStarted?.();
      await new Promise<void>((resolve) => {
        resumeSecureStoreWrite = resolve;
      });
    }
    setItemCalls.push({ key, value });
    secureStore.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    if (failSecureStoreDeletes) throw new Error("secure store unavailable");
    secureStore.delete(key);
  },
}));

vi.mock("expo-constants", () => ({
  default: { expoConfig: { hostUri: "127.0.0.1:8081" } },
}));

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);
vi.stubGlobal("__DEV__", true);

const {
  clearSession,
  getAccessToken,
  getSessionUserId,
  hasSession,
  isAccessTokenExpired,
  loginWithPassword,
  logoutSession,
  onAuthLost,
  refreshSession,
  restoreSession,
} = await import("./session-store");

const futureIso = (ms: number) => new Date(Date.now() + ms).toISOString();

const sessionFixture = (overrides: Partial<Record<string, string>> = {}) => ({
  userId: "user-1",
  accessToken: "access-1",
  accessTokenExpiresAt: futureIso(600_000),
  refreshToken: "refresh-1",
  refreshTokenExpiresAt: futureIso(3_000_000),
  sessionId: "11111111-1111-4111-8111-111111111111",
  ...overrides,
});

const jsonResponse = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

beforeEach(async () => {
  failSecureStoreWrites = false;
  failSecureStoreDeletes = false;
  pauseNextSecureStoreWrite = false;
  secureStoreWriteStarted = null;
  resumeSecureStoreWrite = null;
  fetchMock.mockReset();
  await clearSession();
  secureStore.clear();
  setItemCalls.length = 0;
});

describe("restoreSession", () => {
  it("restores a persisted session blob", async () => {
    secureStore.set("runsheet.session.v1", JSON.stringify(sessionFixture()));
    await restoreSession();
    expect(hasSession()).toBe(true);
    expect(getAccessToken()).toBe("access-1");
    expect(getSessionUserId()).toBe("user-1");
  });

  it("treats a corrupt blob as signed out", async () => {
    secureStore.set("runsheet.session.v1", "{not json");
    await restoreSession();
    expect(hasSession()).toBe(false);
  });

  it("rejects a signed-out tombstone and retries its cleanup", async () => {
    secureStore.set(
      "runsheet.session.v1",
      JSON.stringify({ state: "signed-out", version: 1 }),
    );
    failSecureStoreDeletes = true;

    await restoreSession();
    expect(hasSession()).toBe(false);
    expect(secureStore.has("runsheet.session.v1")).toBe(true);

    failSecureStoreDeletes = false;
    await restoreSession();
    expect(hasSession()).toBe(false);
    expect(secureStore.has("runsheet.session.v1")).toBe(false);
  });
});

describe("isAccessTokenExpired", () => {
  it("is expired without a session and within the skew window", async () => {
    expect(isAccessTokenExpired()).toBe(true);
    secureStore.set(
      "runsheet.session.v1",
      JSON.stringify(
        sessionFixture({ accessTokenExpiresAt: futureIso(10_000) }),
      ),
    );
    await restoreSession();
    // 10s remaining is inside the 30s skew.
    expect(isAccessTokenExpired()).toBe(true);
  });

  it("is valid with comfortable time remaining", async () => {
    secureStore.set("runsheet.session.v1", JSON.stringify(sessionFixture()));
    await restoreSession();
    expect(isAccessTokenExpired()).toBe(false);
  });
});

describe("loginWithPassword", () => {
  it("persists the returned session", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, sessionFixture()));
    await loginWithPassword({ email: "a@b.co", password: "pw" });
    expect(hasSession()).toBe(true);
    expect(secureStore.get("runsheet.session.v1")).toContain("refresh-1");
  });

  it("maps REST errors to AppError categories", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, {
        error: { code: "INVALID_CREDENTIALS", message: "Invalid" },
      }),
    );
    await expect(
      loginWithPassword({ email: "a@b.co", password: "pw" }),
    ).rejects.toMatchObject({
      category: "validation",
      code: "INVALID_CREDENTIALS",
    });
    expect(hasSession()).toBe(false);
  });

  it("rejects a malformed successful session response", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { accessToken: "only" }));
    await expect(
      loginWithPassword({ email: "a@b.co", password: "pw" }),
    ).rejects.toMatchObject({ category: "serverFailure" });
    expect(hasSession()).toBe(false);
  });
});

describe("refreshSession", () => {
  beforeEach(async () => {
    secureStore.set("runsheet.session.v1", JSON.stringify(sessionFixture()));
    await restoreSession();
  });

  it("persists the rotated pair before resolving", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        200,
        sessionFixture({ accessToken: "access-2", refreshToken: "refresh-2" }),
      ),
    );
    const outcome = await refreshSession();
    expect(outcome).toBe("ok");
    // The rotated refresh token was written to SecureStore during the call.
    const persisted = setItemCalls.at(-1);
    expect(persisted?.value).toContain("refresh-2");
    expect(getAccessToken()).toBe("access-2");
  });

  it("keeps the session on network failure", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));
    const outcome = await refreshSession();
    expect(outcome).toBe("network");
    expect(hasSession()).toBe(true);
    expect(getAccessToken()).toBe("access-1");
  });

  it("fails closed when a rotated token cannot be persisted", async () => {
    const lost = vi.fn();
    const unsubscribe = onAuthLost(lost);
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        200,
        sessionFixture({ accessToken: "access-2", refreshToken: "refresh-2" }),
      ),
    );
    failSecureStoreWrites = true;

    expect(await refreshSession()).toBe("unauthenticated");
    expect(hasSession()).toBe(false);
    expect(secureStore.has("runsheet.session.v1")).toBe(false);
    expect(lost).toHaveBeenCalledOnce();
    unsubscribe();
  });

  it("clears the session and notifies only on server-confirmed rejection", async () => {
    const lost = vi.fn();
    const unsubscribe = onAuthLost(lost);
    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, {
        error: { code: "UNAUTHENTICATED", message: "Refresh token invalid" },
      }),
    );
    const outcome = await refreshSession();
    expect(outcome).toBe("unauthenticated");
    expect(hasSession()).toBe(false);
    expect(lost).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("is single-flight: concurrent callers share one request", async () => {
    let resolveResponse: ((response: Response) => void) | undefined;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveResponse = resolve;
        }),
    );
    const first = refreshSession();
    const second = refreshSession();
    resolveResponse?.(
      jsonResponse(200, sessionFixture({ refreshToken: "refresh-2" })),
    );
    const outcomes = await Promise.all([first, second]);
    expect(outcomes).toEqual(["ok", "ok"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not let a stale refresh overwrite a newer login", async () => {
    let resolveRefresh: ((response: Response) => void) | undefined;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveRefresh = resolve;
        }),
    );
    const staleRefresh = refreshSession();

    await clearSession();
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        200,
        sessionFixture({
          userId: "user-2",
          accessToken: "access-b",
          refreshToken: "refresh-b",
          sessionId: "22222222-2222-4222-8222-222222222222",
        }),
      ),
    );
    await loginWithPassword({ email: "b@example.com", password: "pw" });

    resolveRefresh?.(
      jsonResponse(
        200,
        sessionFixture({ accessToken: "stale-a", refreshToken: "stale-a" }),
      ),
    );
    await staleRefresh;

    expect(getSessionUserId()).toBe("user-2");
    expect(getAccessToken()).toBe("access-b");
    expect(secureStore.get("runsheet.session.v1")).toContain("refresh-b");
    expect(secureStore.get("runsheet.session.v1")).not.toContain("stale-a");
  });

  it("serializes a refresh write with a newer login", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        200,
        sessionFixture({ accessToken: "refresh-a", refreshToken: "refresh-a" }),
      ),
    );
    const writeStarted = new Promise<void>((resolve) => {
      secureStoreWriteStarted = resolve;
    });
    pauseNextSecureStoreWrite = true;
    const oldRefresh = refreshSession();
    await writeStarted;

    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        200,
        sessionFixture({
          userId: "user-2",
          accessToken: "access-b",
          refreshToken: "refresh-b",
          sessionId: "22222222-2222-4222-8222-222222222222",
        }),
      ),
    );
    const newerLogin = loginWithPassword({
      email: "b@example.com",
      password: "pw",
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(setItemCalls).toEqual([]);

    resumeSecureStoreWrite?.();
    await Promise.all([oldRefresh, newerLogin]);

    expect(getSessionUserId()).toBe("user-2");
    expect(getAccessToken()).toBe("access-b");
    expect(secureStore.get("runsheet.session.v1")).toContain("refresh-b");
    expect(setItemCalls.at(-1)?.value).toContain("refresh-b");
  });

  it("does not emit auth loss for a stale rejected refresh", async () => {
    let resolveRefresh: ((response: Response) => void) | undefined;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveRefresh = resolve;
        }),
    );
    const lost = vi.fn();
    const unsubscribe = onAuthLost(lost);
    const staleRefresh = refreshSession();

    await clearSession();
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        200,
        sessionFixture({
          userId: "user-2",
          accessToken: "access-b",
          refreshToken: "refresh-b",
          sessionId: "22222222-2222-4222-8222-222222222222",
        }),
      ),
    );
    await loginWithPassword({ email: "b@example.com", password: "pw" });
    resolveRefresh?.(
      jsonResponse(401, {
        error: { code: "UNAUTHENTICATED", message: "Refresh token invalid" },
      }),
    );
    await staleRefresh;

    expect(getSessionUserId()).toBe("user-2");
    expect(lost).not.toHaveBeenCalled();
    unsubscribe();
  });
});

describe("logoutSession", () => {
  it("clears the session even when the server is unreachable", async () => {
    secureStore.set("runsheet.session.v1", JSON.stringify(sessionFixture()));
    await restoreSession();
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await logoutSession();
    expect(hasSession()).toBe(false);
    expect(secureStore.has("runsheet.session.v1")).toBe(false);
  });

  it("cannot restore credentials when SecureStore deletion fails", async () => {
    secureStore.set("runsheet.session.v1", JSON.stringify(sessionFixture()));
    await restoreSession();
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    failSecureStoreDeletes = true;

    await logoutSession();
    expect(hasSession()).toBe(false);
    expect(secureStore.get("runsheet.session.v1")).toBe(
      JSON.stringify({ state: "signed-out", version: 1 }),
    );

    // Simulate the next boot while cleanup is still unavailable.
    await restoreSession();
    expect(hasSession()).toBe(false);
  });
});
