import { describe, expect, it, vi } from "vitest";
import { apiBaseUrl } from "@/lib/env";
import { postJson } from "./client";
import { ApiError } from "./types";

const fakeResponse = (body: unknown, status = 200): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as unknown as Response;

const respondWith = (body: unknown, status = 200) =>
  vi.fn(async () => fakeResponse(body, status)) as unknown as typeof fetch;

describe("postJson", () => {
  it("POSTs JSON to the API base URL, non-credentialed, with the serialized body", async () => {
    let url = "";
    let init: RequestInit | undefined;
    const fetchImpl = vi.fn(
      async (input: RequestInfo | URL, i?: RequestInit) => {
        url = String(input);
        init = i;
        return fakeResponse({ ok: true });
      },
    ) as unknown as typeof fetch;

    const result = await postJson<{ ok: boolean }, { key: string }>(
      "/external/briefing/resolve",
      { key: "abc" },
      { fetchImpl },
    );

    expect(result).toEqual({ ok: true });
    expect(url).toBe(`${apiBaseUrl}/external/briefing/resolve`);
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("omit");
    expect(init?.headers).toEqual({ "content-type": "application/json" });
    expect(init?.body).toBe(JSON.stringify({ key: "abc" }));
  });

  it("throws ApiError(rate_limited) on HTTP 429", async () => {
    await expect(
      postJson(
        "/x",
        {},
        { fetchImpl: respondWith({ code: "RATE_LIMITED" }, 429) },
      ),
    ).rejects.toMatchObject({ kind: "rate_limited", status: 429 });
  });

  it("throws ApiError(http) on other non-2xx", async () => {
    await expect(
      postJson("/x", {}, { fetchImpl: respondWith({}, 500) }),
    ).rejects.toMatchObject({ kind: "http", status: 500 });
  });

  it("throws ApiError(network) when fetch rejects", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    const error = await postJson("/x", {}, { fetchImpl }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).kind).toBe("network");
  });

  it("throws ApiError(parse) when the body is not JSON", async () => {
    const fetchImpl = vi.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => {
            throw new Error("bad json");
          },
        }) as unknown as Response,
    ) as unknown as typeof fetch;
    await expect(postJson("/x", {}, { fetchImpl })).rejects.toMatchObject({
      kind: "parse",
    });
  });
});
