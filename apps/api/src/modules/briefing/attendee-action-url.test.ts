import { describe, expect, it } from "vitest";
import { buildAttendeeActionUrl } from "./attendee-action-url";

describe("buildAttendeeActionUrl", () => {
  it("builds the attendee briefing URL", () => {
    expect(buildAttendeeActionUrl("https://ext.example.com", "KEY123")).toBe(
      "https://ext.example.com/b/KEY123",
    );
  });

  it("trims trailing slashes on the origin", () => {
    expect(buildAttendeeActionUrl("https://ext.example.com/", "KEY")).toBe(
      "https://ext.example.com/b/KEY",
    );
    expect(buildAttendeeActionUrl("https://ext.example.com///", "KEY")).toBe(
      "https://ext.example.com/b/KEY",
    );
  });

  it("throws when the origin is missing", () => {
    expect(() => buildAttendeeActionUrl("", "KEY")).toThrow();
    expect(() => buildAttendeeActionUrl("   ", "KEY")).toThrow();
  });

  it("throws when the access key is missing", () => {
    expect(() =>
      buildAttendeeActionUrl("https://ext.example.com", ""),
    ).toThrow();
  });
});
