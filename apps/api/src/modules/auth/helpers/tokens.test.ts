import { describe, expect, it } from "vitest";
import { generateCsrfToken, generateRefreshToken } from "./tokens";

describe("auth token helpers", () => {
  it("generates non-empty, unique base64url refresh tokens", () => {
    const first = generateRefreshToken();
    const second = generateRefreshToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(first.length).toBe(43);
    expect(first).not.toBe(second);
  });

  it("generates non-empty, unique base64url csrf tokens", () => {
    const first = generateCsrfToken();
    const second = generateCsrfToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(first.length).toBe(43);
    expect(first).not.toBe(second);
  });
});
