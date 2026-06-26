import { describe, expect, it, vi } from "vitest";
import { briefingQueryOptions, resolveBriefing } from "./briefing";

const KEY = "k".repeat(24);

const fakeResponse = (body: unknown, status = 200): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as unknown as Response;

const capturingFetch = (body: unknown, status = 200) => {
  const captured: { url: string; init?: RequestInit | undefined } = {
    url: "",
  };
  const fetchImpl = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      captured.url = String(input);
      captured.init = init;
      return fakeResponse(body, status);
    },
  ) as unknown as typeof fetch;
  return { fetchImpl, captured };
};

describe("resolveBriefing", () => {
  it("sends the key only in the POST body (never the URL) and returns the model on ok", async () => {
    const model = { type: "doc", style: {}, content: [] };
    const { fetchImpl, captured } = capturingFetch({ state: "ok", model });

    const outcome = await resolveBriefing(KEY, { fetchImpl });

    expect(outcome).toEqual({ state: "ok", model });
    expect(captured.url).not.toContain(KEY);
    expect(captured.init?.body).toBe(JSON.stringify({ key: KEY }));
  });

  it("passes no_template and unavailable bodies through", async () => {
    expect(
      await resolveBriefing(KEY, {
        fetchImpl: capturingFetch({ state: "no_template" }).fetchImpl,
      }),
    ).toEqual({ state: "no_template" });
    expect(
      await resolveBriefing(KEY, {
        fetchImpl: capturingFetch({ state: "unavailable" }).fetchImpl,
      }),
    ).toEqual({ state: "unavailable" });
  });

  it("treats an ok body without a model object as unavailable", async () => {
    expect(
      await resolveBriefing(KEY, {
        fetchImpl: capturingFetch({ state: "ok" }).fetchImpl,
      }),
    ).toEqual({ state: "unavailable" });
  });

  it("maps HTTP 429 to rate_limited", async () => {
    expect(
      await resolveBriefing(KEY, {
        fetchImpl: capturingFetch({ code: "RATE_LIMITED" }, 429).fetchImpl,
      }),
    ).toEqual({ state: "rate_limited" });
  });

  it("maps non-2xx, network, and parse failures to unavailable (no enumeration signal)", async () => {
    expect(
      await resolveBriefing(KEY, {
        fetchImpl: capturingFetch({}, 500).fetchImpl,
      }),
    ).toEqual({ state: "unavailable" });

    const throwing = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await resolveBriefing(KEY, { fetchImpl: throwing })).toEqual({
      state: "unavailable",
    });

    const badJson = vi.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => {
            throw new Error("bad json");
          },
        }) as unknown as Response,
    ) as unknown as typeof fetch;
    expect(await resolveBriefing(KEY, { fetchImpl: badJson })).toEqual({
      state: "unavailable",
    });
  });
});

describe("briefingQueryOptions", () => {
  it("uses a generic query key that never contains the raw access key", () => {
    const options = briefingQueryOptions(KEY);
    expect(options.queryKey).toEqual(["briefing", "resolve"]);
    expect(JSON.stringify(options.queryKey)).not.toContain(KEY);
  });

  it("is disabled without a key and enabled with one", () => {
    expect(briefingQueryOptions(null).enabled).toBe(false);
    expect(briefingQueryOptions(KEY).enabled).toBe(true);
  });

  it("never retries and is always stale", () => {
    const options = briefingQueryOptions(KEY);
    expect(options.retry).toBe(false);
    expect(options.staleTime).toBe(0);
  });
});
