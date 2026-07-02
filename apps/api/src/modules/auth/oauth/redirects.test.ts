import { describe, expect, it } from "vitest";
import {
  buildOAuthFailureRedirect,
  dashboardOrigin,
  defaultSuccessPathForIntent,
  sanitizeRedirectPath,
} from "./redirects";

describe("sanitizeRedirectPath", () => {
  it("keeps same-origin relative paths including search and hash", () => {
    expect(sanitizeRedirectPath("/workspaces/acme?tab=a#top")).toBe(
      "/workspaces/acme?tab=a#top",
    );
    expect(sanitizeRedirectPath("/")).toBe("/");
  });

  it.each([
    ["empty", ""],
    ["null", null],
    ["absolute URL", "https://evil.example/phish"],
    ["protocol-relative", "//evil.example/phish"],
    ["missing leading slash", "workspaces"],
    ["backslash host trick", "/\\evil.example"],
  ])("rejects %s values", (_name, value) => {
    expect(sanitizeRedirectPath(value)).toBeNull();
  });
});

describe("buildOAuthFailureRedirect", () => {
  it("points at /oauth-error on the dashboard origin with reason=failed", () => {
    const url = new URL(buildOAuthFailureRedirect());
    expect(url.origin).toBe(dashboardOrigin());
    expect(url.pathname).toBe("/oauth-error");
    expect(url.searchParams.get("reason")).toBe("failed");
    expect(url.searchParams.has("next")).toBe(false);
  });

  it("only carries sanitized next paths", () => {
    const safe = new URL(buildOAuthFailureRedirect("/workspaces/acme"));
    expect(safe.searchParams.get("next")).toBe("/workspaces/acme");

    const unsafe = new URL(buildOAuthFailureRedirect("https://evil.example"));
    expect(unsafe.searchParams.has("next")).toBe(false);
  });
});

describe("defaultSuccessPathForIntent", () => {
  it("maps every intent to its landing path", () => {
    expect(defaultSuccessPathForIntent("sign_in")).toBe("/");
    expect(defaultSuccessPathForIntent("link")).toBe(
      "/workspaces?account=google",
    );
    expect(defaultSuccessPathForIntent("invitation_accept")).toBe("/");
  });
});
