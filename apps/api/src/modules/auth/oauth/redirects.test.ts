import { describe, expect, it, vi } from "vitest";

const OAUTH_TEST_TIMEOUT_MS = 20_000;

describe("OAuth redirects", () => {
  it(
    "returns the account Google tab for link success",
    async () => {
      vi.resetModules();
      const { defaultSuccessPathForIntent } = await import("./redirects");

      expect(defaultSuccessPathForIntent("link")).toBe(
        "/workspaces?account=google",
      );
    },
    OAUTH_TEST_TIMEOUT_MS,
  );
});
