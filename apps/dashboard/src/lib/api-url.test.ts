import { describe, expect, it } from "vitest";
import { normalizeDashboardApiUrl } from "@/lib/api-url";

describe("normalizeDashboardApiUrl", () => {
  it("normalizes whitespace and a trailing slash to the API origin", () => {
    expect(normalizeDashboardApiUrl("  https://api.example.com/  ")).toBe(
      "https://api.example.com",
    );
  });

  it.each([
    ["path", "https://api.example.com/graphql"],
    ["query", "https://api.example.com?debug=true"],
    ["hash", "https://api.example.com#graphql"],
  ])("rejects a URL with a %s", (_case, value) => {
    expect(() => normalizeDashboardApiUrl(value)).toThrow(
      "VITE_API_URL must be a base origin",
    );
  });

  it("rejects non-absolute URLs", () => {
    expect(() => normalizeDashboardApiUrl("/api")).toThrow(
      "VITE_API_URL must be an absolute URL",
    );
  });

  it.each([
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://[::1]:3000",
  ])("rejects local API hosts for builds: %s", (value) => {
    expect(() => normalizeDashboardApiUrl(value)).toThrow(
      "VITE_API_URL must not point at localhost",
    );
  });

  it("allows localhost when explicitly requested for development and tests", () => {
    expect(
      normalizeDashboardApiUrl("http://localhost:3000", {
        allowLocalhost: true,
      }),
    ).toBe("http://localhost:3000");
  });
});
