import { describe, expect, it, vi } from "vitest";
import { buildGoogleOAuthStartUrl } from "./google-oauth-url";

// Pin the dashboard API origin so the assertions don't depend on whatever
// `VITE_API_URL` happens to be set to in the test runner's environment
// (e.g. `pnpm verify` exports it for the build step).
vi.mock("@/lib/env", () => ({ apiUrl: "http://localhost:3000" }));

describe("buildGoogleOAuthStartUrl", () => {
  it("builds sign-in URLs with safe next paths", () => {
    expect(
      buildGoogleOAuthStartUrl({
        intent: "sign_in",
        next: "/workspaces?tab=mine",
      }),
    ).toBe(
      "http://localhost:3000/auth/oauth/google/start?intent=sign_in&next=%2Fworkspaces%3Ftab%3Dmine",
    );
  });

  it("drops unsafe next values", () => {
    expect(
      buildGoogleOAuthStartUrl({
        intent: "sign_in",
        next: "https://evil.test",
      }),
    ).toBe("http://localhost:3000/auth/oauth/google/start?intent=sign_in");
  });

  it("builds invitation acceptance URLs", () => {
    expect(
      buildGoogleOAuthStartUrl({
        intent: "invitation_accept",
        next: "/invite/raw-token",
        invitationToken: "raw-token",
      }),
    ).toBe(
      "http://localhost:3000/auth/oauth/google/start?intent=invitation_accept&next=%2Finvite%2Fraw-token&invitation_token=raw-token",
    );
  });
});
