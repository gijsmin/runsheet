import { randomUUID } from "node:crypto";
import type { AuthSession } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { toAuthSessionInfo } from "./sessions.mapper";

const createSession = (): AuthSession => ({
  id: randomUUID(),
  userId: randomUUID(),
  refreshTokenHash: "stored-refresh-hash",
  expiresAt: new Date("2026-06-01T12:00:00.000Z"),
  revokedAt: null,
  userAgent: "Browser/1.0",
  ipAddress: "203.0.113.42",
  city: "Amsterdam",
  country: "NL",
  createdAt: new Date("2026-06-01T10:00:00.000Z"),
  updatedAt: new Date("2026-06-01T10:00:00.000Z"),
});

describe("toAuthSessionInfo", () => {
  it("projects only the documented public shape", () => {
    const baseSession = createSession();
    const result = toAuthSessionInfo(baseSession, baseSession.id);

    expect(Object.keys(result).sort()).toEqual([
      "city",
      "country",
      "createdAt",
      "expiresAt",
      "id",
      "ipAddress",
      "isCurrent",
      "userAgent",
    ]);
    expect(JSON.stringify(result)).not.toContain("stored-refresh-hash");
    expect(result).toEqual({
      id: baseSession.id,
      userAgent: "Browser/1.0",
      ipAddress: "203.0.113.42",
      city: "Amsterdam",
      country: "NL",
      isCurrent: true,
      createdAt: baseSession.createdAt,
      expiresAt: baseSession.expiresAt,
    });
  });

  it("forwards null city and country when geolocation headers were absent", () => {
    const baseSession: AuthSession = {
      ...createSession(),
      city: null,
      country: null,
    };
    const result = toAuthSessionInfo(baseSession, baseSession.id);
    expect(result.city).toBeNull();
    expect(result.country).toBeNull();
  });

  it("sets isCurrent from the current session id", () => {
    const baseSession = createSession();
    expect(toAuthSessionInfo(baseSession, baseSession.id).isCurrent).toBe(true);
    expect(toAuthSessionInfo(baseSession, randomUUID()).isCurrent).toBe(false);
  });
});
