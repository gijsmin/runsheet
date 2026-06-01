import { describe, expect, it } from "vitest";
import { getInvitationStatus } from "@/modules/workspaces/invitations/mapper";

const NOW = new Date("2030-01-15T12:00:00.000Z");
const PAST = new Date("2029-01-01T00:00:00.000Z");
const FUTURE = new Date("2030-06-01T00:00:00.000Z");

describe("getInvitationStatus", () => {
  it("returns ACCEPTED when acceptedAt is set, regardless of revoked/expired", () => {
    expect(
      getInvitationStatus(
        { acceptedAt: PAST, revokedAt: PAST, expiresAt: PAST },
        NOW,
      ),
    ).toBe("ACCEPTED");
  });

  it("returns REVOKED when revokedAt is set and not accepted, even if expired", () => {
    expect(
      getInvitationStatus(
        { acceptedAt: null, revokedAt: PAST, expiresAt: PAST },
        NOW,
      ),
    ).toBe("REVOKED");
  });

  it("returns EXPIRED when expiresAt <= now and not accepted/revoked", () => {
    expect(
      getInvitationStatus(
        { acceptedAt: null, revokedAt: null, expiresAt: PAST },
        NOW,
      ),
    ).toBe("EXPIRED");
    expect(
      getInvitationStatus(
        { acceptedAt: null, revokedAt: null, expiresAt: NOW },
        NOW,
      ),
    ).toBe("EXPIRED");
  });

  it("returns PENDING when in the future and not accepted/revoked", () => {
    expect(
      getInvitationStatus(
        { acceptedAt: null, revokedAt: null, expiresAt: FUTURE },
        NOW,
      ),
    ).toBe("PENDING");
  });
});
