import { describe, expect, it } from "vitest";
import {
  generateInvitationToken,
  hashInvitationToken,
  isInvitationTokenFormat,
} from "@/modules/workspaces/invitations/token";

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
    const h1 = hashInvitationToken(raw);
    const h2 = hashInvitationToken(raw);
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
    expect(hashInvitationToken("a")).not.toBe(hashInvitationToken("b"));
  });
});
