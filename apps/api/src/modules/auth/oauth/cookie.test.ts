import { describe, expect, it } from "vitest";
import { OAUTH_COOKIE_NAME } from "./cookie";

describe("OAuth cookie", () => {
  it("uses the spec-defined OAuth state cookie name", () => {
    expect(OAUTH_COOKIE_NAME).toBe("rs_oauth_state");
  });
});
