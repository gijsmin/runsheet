import { describe, expect, it } from "vitest";
import { formatAbsoluteDate } from "@/lib/format-date";

describe("formatAbsoluteDate", () => {
  it("produces a 'MMM D, YYYY' shape", () => {
    expect(formatAbsoluteDate("2026-01-15T12:00:00Z")).toMatch(
      /^[A-Z][a-z]{2} \d{1,2}, 2026$/,
    );
  });

  it("renders the year explicitly", () => {
    expect(formatAbsoluteDate("2024-07-04T12:00:00Z")).toContain("2024");
  });

  it("uses three-letter month abbreviations", () => {
    expect(formatAbsoluteDate("2025-12-15T12:00:00Z")).toMatch(/^Dec /);
  });
});
