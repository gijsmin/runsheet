import { describe, expect, it } from "vitest";
import {
  canRevokeSessionRow,
  formatActiveSessionCount,
  formatDateTime,
  formatLocation,
  formatRelativeTime,
  formatSessionRow,
} from "./format-session-row";

const copy = {
  unknownDevice: "Unknown device",
  unknownIpAddress: "Unknown IP",
  currentActivity: "Active now",
  signedInPrefix: "Signed in",
  expiresPrefix: "Expires",
};

describe("formatSessionRow", () => {
  it("formats parsed device, raw IP, location, dates, and current marker", () => {
    const row = formatSessionRow(
      {
        id: "6f51f4da-7d2d-4d7c-a062-8d6cf7e8f6cf",
        userAgent:
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        ipAddress: "203.0.113.42",
        city: "Amsterdam",
        country: "NL",
        isCurrent: true,
        createdAt: "2026-05-19T10:00:00.000Z",
        expiresAt: "2026-06-18T10:00:00.000Z",
      },
      copy,
      "en-US",
    );

    expect(row).toEqual({
      id: "6f51f4da-7d2d-4d7c-a062-8d6cf7e8f6cf",
      deviceLabel: "macOS · Chrome",
      deviceIconKind: "desktop",
      locationLabel: "Amsterdam, NL",
      ipAddressLabel: "203.0.113.42",
      activityLabel: "Active now",
      signedInLabel: `Signed in ${formatDateTime("2026-05-19T10:00:00.000Z")}`,
      expiresLabel: `Expires ${formatDateTime("2026-06-18T10:00:00.000Z")}`,
      isCurrent: true,
    });
  });

  it("falls back for missing user-agent and IP metadata", () => {
    const row = formatSessionRow(
      {
        id: "2ecb9a0f-4879-4b2f-bdfd-0ec62630e5b6",
        userAgent: null,
        ipAddress: null,
        city: null,
        country: null,
        isCurrent: false,
        createdAt: "2026-05-19T09:30:00.000Z",
        expiresAt: "2026-06-18T09:30:00.000Z",
      },
      copy,
      "en-US",
      new Date("2026-05-19T10:00:00.000Z"),
    );

    expect(row.deviceLabel).toBe("Unknown device");
    expect(row.deviceIconKind).toBe("desktop");
    expect(row.locationLabel).toBeNull();
    expect(row.ipAddressLabel).toBe("Unknown IP");
    expect(row.activityLabel).toBe("30 minutes ago");
  });

  it("flags tablet sessions for the icon picker", () => {
    const row = formatSessionRow(
      {
        id: "a4dbe8aa-3a3d-4cf0-bcb9-22a3e6f6f1fa",
        userAgent:
          "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
        ipAddress: null,
        city: null,
        country: null,
        isCurrent: false,
        createdAt: "2026-05-19T09:30:00.000Z",
        expiresAt: "2026-06-18T09:30:00.000Z",
      },
      copy,
    );

    expect(row.deviceIconKind).toBe("tablet");
    expect(row.deviceLabel).toBe("iPad · Safari");
  });
});

describe("formatLocation", () => {
  it("joins city and country with a comma", () => {
    expect(formatLocation("Amsterdam", "NL")).toBe("Amsterdam, NL");
  });

  it("returns just the country when city is missing", () => {
    expect(formatLocation(null, "NL")).toBe("NL");
    expect(formatLocation("", "NL")).toBe("NL");
  });

  it("returns just the city when country is missing", () => {
    expect(formatLocation("Amsterdam", null)).toBe("Amsterdam");
  });

  it("returns null when neither value is present", () => {
    expect(formatLocation(null, null)).toBeNull();
    expect(formatLocation("", "")).toBeNull();
  });
});

describe("formatActiveSessionCount", () => {
  it("uses singular and plural labels without ICU support", () => {
    expect(
      formatActiveSessionCount(1, {
        one: "{count} active session",
        other: "{count} active sessions",
      }),
    ).toBe("1 active session");
    expect(
      formatActiveSessionCount(2, {
        one: "{count} active session",
        other: "{count} active sessions",
      }),
    ).toBe("2 active sessions");
  });
});

describe("canRevokeSessionRow", () => {
  it("does not expose a revoke action for the current session", () => {
    expect(canRevokeSessionRow({ isCurrent: true })).toBe(false);
    expect(canRevokeSessionRow({ isCurrent: false })).toBe(true);
  });
});

describe("formatRelativeTime", () => {
  it("formats recent past timestamps", () => {
    expect(
      formatRelativeTime(
        "2026-05-19T09:55:00.000Z",
        "en-US",
        new Date("2026-05-19T10:00:00.000Z"),
      ),
    ).toBe("5 minutes ago");
  });
});
