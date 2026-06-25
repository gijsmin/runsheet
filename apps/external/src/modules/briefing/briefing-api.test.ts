import { describe, expect, it, vi } from "vitest";
import {
  buildResolveRequest,
  parseResolveBody,
  resolveBriefing,
} from "./briefing-api";

const KEY = "k".repeat(24);

const fakeResponse = (body: unknown, status = 200): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as unknown as Response;

describe("buildResolveRequest", () => {
  it("puts the key in the JSON body, never in the URL", () => {
    const { url, init } = buildResolveRequest("https://api.example", KEY);
    expect(url).toBe("https://api.example/external/briefing/resolve");
    expect(url).not.toContain(KEY);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ key: KEY }));
    expect(init.credentials).toBe("omit");
  });

  it("attaches an abort signal when given", () => {
    const controller = new AbortController();
    const { init } = buildResolveRequest("https://api", KEY, controller.signal);
    expect(init.signal).toBe(controller.signal);
  });
});

describe("resolveBriefing", () => {
  it("captures the key in the body, not the request URL, and returns the model", async () => {
    let capturedUrl = "";
    let capturedBody: unknown;
    const model = { type: "doc", style: {}, content: [] };
    const fetchImpl = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        capturedUrl = String(input);
        capturedBody = init?.body;
        return fakeResponse({ state: "ok", model });
      },
    );

    const result = await resolveBriefing(KEY, {
      baseUrl: "https://api",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(result).toEqual({ kind: "ok", model });
    expect(capturedUrl).toBe("https://api/external/briefing/resolve");
    expect(capturedUrl).not.toContain(KEY);
    expect(String(capturedBody)).toContain(KEY);
  });

  it("maps no_template and unavailable states", async () => {
    const noTemplate = await resolveBriefing(KEY, {
      baseUrl: "x",
      fetchImpl: (async () =>
        fakeResponse({ state: "no_template" })) as typeof fetch,
    });
    expect(noTemplate).toEqual({ kind: "no_template" });

    const unavailable = await resolveBriefing(KEY, {
      baseUrl: "x",
      fetchImpl: (async () =>
        fakeResponse({ state: "unavailable" })) as typeof fetch,
    });
    expect(unavailable).toEqual({ kind: "unavailable" });
  });

  it("maps 429 to rate_limited", async () => {
    const result = await resolveBriefing(KEY, {
      baseUrl: "x",
      fetchImpl: (async () => fakeResponse({}, 429)) as typeof fetch,
    });
    expect(result).toEqual({ kind: "rate_limited" });
  });

  it("treats non-2xx, network, and parse failures as unavailable", async () => {
    const serverError = await resolveBriefing(KEY, {
      baseUrl: "x",
      fetchImpl: (async () => fakeResponse({}, 500)) as typeof fetch,
    });
    expect(serverError).toEqual({ kind: "unavailable" });

    const networkError = await resolveBriefing(KEY, {
      baseUrl: "x",
      fetchImpl: (async () => {
        throw new Error("network down");
      }) as typeof fetch,
    });
    expect(networkError).toEqual({ kind: "unavailable" });

    const parseError = await resolveBriefing(KEY, {
      baseUrl: "x",
      fetchImpl: (async () =>
        ({
          ok: true,
          status: 200,
          json: async () => {
            throw new Error("bad json");
          },
        }) as unknown as Response) as typeof fetch,
    });
    expect(parseError).toEqual({ kind: "unavailable" });
  });
});

describe("parseResolveBody", () => {
  it("rejects non-ok / malformed shapes (no oracle)", () => {
    expect(parseResolveBody(null)).toEqual({ kind: "unavailable" });
    expect(parseResolveBody("nope")).toEqual({ kind: "unavailable" });
    expect(parseResolveBody({ state: "ok" })).toEqual({ kind: "unavailable" });
    expect(parseResolveBody({ state: "mystery" })).toEqual({
      kind: "unavailable",
    });
  });
});
