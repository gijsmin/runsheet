import { describe, expect, it } from "vitest";
import {
  eventSwatchClassName,
  formatEventDateLabel,
} from "@/modules/events/lib/format-event-display";

describe("eventSwatchClassName", () => {
  it("returns one of the configured swatch classes", () => {
    const allowed = [
      "bg-status-purple",
      "bg-brand",
      "bg-status-orange",
      "bg-status-green",
      "bg-status-gray",
    ];
    expect(allowed).toContain(eventSwatchClassName("event-1"));
  });

  it("is deterministic for the same id", () => {
    expect(eventSwatchClassName("evt_abc123")).toBe(
      eventSwatchClassName("evt_abc123"),
    );
  });

  it("varies across different ids", () => {
    const samples = ["a", "b", "c", "d", "e", "f"].map(eventSwatchClassName);
    const unique = new Set(samples);
    expect(unique.size).toBeGreaterThan(1);
  });

  it("handles the empty string without crashing", () => {
    expect(eventSwatchClassName("")).toBe("bg-status-purple");
  });
});

describe("formatEventDateLabel", () => {
  it("returns an empty string when the event has no dates", () => {
    expect(formatEventDateLabel({ dates: null })).toBe("");
    expect(formatEventDateLabel({ dates: [] })).toBe("");
    expect(formatEventDateLabel({})).toBe("");
  });

  it("uses the earliest date in the array", () => {
    const label = formatEventDateLabel({
      dates: [
        { startsAt: "2026-06-15T12:00:00Z" },
        { startsAt: "2026-01-15T12:00:00Z" },
        { startsAt: "2026-12-15T12:00:00Z" },
      ],
    });
    expect(label).toContain("2026");
    expect(label.startsWith("Jan ")).toBe(true);
  });

  it("formats with a 'MMM D, YYYY' shape", () => {
    expect(
      formatEventDateLabel({ dates: [{ startsAt: "2024-03-10T12:00:00Z" }] }),
    ).toMatch(/^[A-Z][a-z]{2} \d{1,2}, 2024$/);
  });
});
