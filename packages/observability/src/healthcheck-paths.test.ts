import { describe, expect, it } from "vitest";
import { isHealthcheckPath } from "./healthcheck-paths";

describe("isHealthcheckPath", () => {
  it("matches the known liveness/readiness paths", () => {
    expect(isHealthcheckPath("/health")).toBe(true);
    expect(isHealthcheckPath("/ready")).toBe(true);
    expect(isHealthcheckPath("/readiness")).toBe(true);
  });

  it("ignores the query string", () => {
    expect(isHealthcheckPath("/health?probe=k8s")).toBe(true);
  });

  it("ignores the fragment", () => {
    expect(isHealthcheckPath("/health#debug")).toBe(true);
    expect(isHealthcheckPath("/health?probe=k8s#debug")).toBe(true);
  });

  it("does not match other paths or missing urls", () => {
    expect(isHealthcheckPath("/healthz")).toBe(false);
    expect(isHealthcheckPath("/graphql")).toBe(false);
    expect(isHealthcheckPath(undefined)).toBe(false);
  });
});
