import { describe, expect, it } from "vitest";
import {
  generateInvitationToken,
  hashInvitationToken,
  isInvitationTokenFormat,
} from "./invitation-token";

const SECRET = "test-secret-for-invitation-token-hashing";

describe("invitation token", () => {
  it("generates unique 24-character base64url tokens", () => {
    const a = generateInvitationToken();
    const b = generateInvitationToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(b).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(a).not.toBe(b);
  });

  it("hashes deterministically and never equals the raw token", () => {
    const raw = generateInvitationToken();
    const h1 = hashInvitationToken(raw, SECRET);
    const h2 = hashInvitationToken(raw, SECRET);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(raw);
    expect(h1).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("validates only exact 24-character base64url token strings", () => {
    expect(isInvitationTokenFormat("A".repeat(23))).toBe(false);
    expect(isInvitationTokenFormat("A".repeat(24))).toBe(true);
    expect(isInvitationTokenFormat(`${"A".repeat(23)}+`)).toBe(false);
    expect(isInvitationTokenFormat("A".repeat(25))).toBe(false);
  });

  it("produces different hashes for different tokens", () => {
    expect(hashInvitationToken("a", SECRET)).not.toBe(
      hashInvitationToken("b", SECRET),
    );
  });

  it("produces different hashes for the same token under different secrets", () => {
    const raw = generateInvitationToken();
    expect(hashInvitationToken(raw, "secret-one")).not.toBe(
      hashInvitationToken(raw, "secret-two"),
    );
  });
});
