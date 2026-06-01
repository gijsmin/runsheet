import { createRequest, makeOperation } from "urql";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addCsrfHeaderToOperation,
  buildCsrfHeader,
  ensureCsrfBootstrap,
  mergeHeaders,
  parseCsrfCookie,
  readCsrfCookieFromDocument,
} from "@/lib/csrf";
import { csrfBootstrapUrl } from "@/lib/env";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("parseCsrfCookie", () => {
  it.each([
    ["", null],
    ["theme=dark", null],
    ["rs_csrf=csrf-token", "csrf-token"],
    ["theme=dark; rs_csrf=csrf-token; locale=en", "csrf-token"],
    ["theme=dark;rs_csrf=csrf-token", "csrf-token"],
    ["rs_csrf=", ""],
  ])("reads %s", (cookieString, expectedToken) => {
    expect(parseCsrfCookie(cookieString)).toBe(expectedToken);
  });
});

describe("readCsrfCookieFromDocument", () => {
  it("returns null when document is unavailable", () => {
    expect(readCsrfCookieFromDocument()).toBeNull();
  });

  it("reads the csrf cookie from document.cookie", () => {
    vi.stubGlobal("document", {
      cookie: "theme=dark; rs_csrf=browser-token",
    });

    expect(readCsrfCookieFromDocument()).toBe("browser-token");
  });
});

describe("buildCsrfHeader", () => {
  it("builds the expected csrf header", () => {
    expect(buildCsrfHeader("csrf-token")).toEqual({
      "X-CSRF-Token": "csrf-token",
    });
  });
});

describe("mergeHeaders", () => {
  it("merges undefined headers with the csrf header", () => {
    const headers = mergeHeaders(undefined, buildCsrfHeader("csrf-token"));

    expect(headers.get("X-CSRF-Token")).toBe("csrf-token");
  });

  it("overwrites an existing csrf token on a plain object", () => {
    const headers = mergeHeaders(
      {
        Accept: "application/json",
        "X-CSRF-Token": "stale-token",
      },
      buildCsrfHeader("fresh-token"),
    );

    expect(headers.get("Accept")).toBe("application/json");
    expect(headers.get("X-CSRF-Token")).toBe("fresh-token");
  });

  it("preserves Headers instances while replacing the csrf token", () => {
    const headers = mergeHeaders(
      new Headers({
        "x-csrf-token": "stale-token",
        "x-trace-id": "trace-1",
      }),
      buildCsrfHeader("fresh-token"),
    );

    expect(headers.get("x-trace-id")).toBe("trace-1");
    expect(headers.get("X-CSRF-Token")).toBe("fresh-token");
  });

  it("accepts tuple-array headers", () => {
    const headers = mergeHeaders(
      [
        ["accept", "application/json"],
        ["x-csrf-token", "stale-token"],
      ],
      buildCsrfHeader("fresh-token"),
    );

    expect(headers.get("accept")).toBe("application/json");
    expect(headers.get("x-csrf-token")).toBe("fresh-token");
  });
});

describe("addCsrfHeaderToOperation", () => {
  it("returns the original operation when no token exists", () => {
    const operation = makeOperation(
      "query",
      createRequest("{ __typename }", {}),
      {
        url: "/graphql",
        requestPolicy: "cache-first",
      },
    );

    expect(addCsrfHeaderToOperation(operation, null)).toBe(operation);
  });

  it("adds the csrf header while preserving object fetch options", () => {
    const operation = makeOperation(
      "query",
      createRequest("{ __typename }", {}),
      {
        url: "/graphql",
        requestPolicy: "cache-first",
        fetchOptions: {
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRF-Token": "stale-token",
          },
        },
      },
    );

    const nextOperation = addCsrfHeaderToOperation(operation, "fresh-token");
    const fetchOptions = nextOperation.context.fetchOptions;

    expect(fetchOptions).toMatchObject({
      credentials: "include",
    });
    expect(fetchOptions).not.toBe(operation.context.fetchOptions);

    const headers = (fetchOptions as RequestInit).headers;
    expect(new Headers(headers).get("Accept")).toBe("application/json");
    expect(new Headers(headers).get("X-CSRF-Token")).toBe("fresh-token");
  });

  it("preserves function fetch options", () => {
    const operation = makeOperation(
      "mutation",
      createRequest("mutation Example { __typename }", {}),
      {
        url: "/graphql",
        requestPolicy: "network-only",
        fetchOptions: () => ({
          credentials: "include",
          headers: [["x-feature-flag", "enabled"]],
        }),
      },
    );

    const nextOperation = addCsrfHeaderToOperation(operation, "fresh-token");
    const fetchOptions = nextOperation.context.fetchOptions;

    expect(typeof fetchOptions).toBe("function");

    const resolvedFetchOptions = (fetchOptions as () => RequestInit)();
    expect(resolvedFetchOptions.credentials).toBe("include");
    expect(
      new Headers(resolvedFetchOptions.headers).get("x-feature-flag"),
    ).toBe("enabled");
    expect(new Headers(resolvedFetchOptions.headers).get("X-CSRF-Token")).toBe(
      "fresh-token",
    );
  });
});

describe("ensureCsrfBootstrap", () => {
  it("returns immediately outside the browser runtime", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    await ensureCsrfBootstrap();

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("skips bootstrap when the csrf cookie already exists", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", { cookie: "rs_csrf=existing-token" });
    vi.stubGlobal("fetch", fetchSpy);

    await ensureCsrfBootstrap();

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("bootstraps the csrf cookie when missing", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", { cookie: "" });
    vi.stubGlobal("fetch", fetchSpy);

    await ensureCsrfBootstrap();

    expect(fetchSpy).toHaveBeenCalledWith(csrfBootstrapUrl, {
      method: "GET",
      credentials: "include",
    });
  });

  it("swallows network failures", async () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", { cookie: "" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    await expect(ensureCsrfBootstrap()).resolves.toBeUndefined();
  });
});
