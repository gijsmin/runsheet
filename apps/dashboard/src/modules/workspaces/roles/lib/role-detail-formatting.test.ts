import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatEventDateRange,
  getUserName,
} from "@/modules/workspaces/roles/lib/role-detail-formatting";

describe("role detail formatting", () => {
  it("builds a display name with email fallback", () => {
    expect(
      getUserName({
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
      }),
    ).toBe("Ada Lovelace");
    expect(
      getUserName({
        firstName: "",
        lastName: null,
        email: "fallback@example.com",
      }),
    ).toBe("fallback@example.com");
  });

  it("formats dates and dedupes single-day event ranges", () => {
    expect(formatDate("2026-05-14T09:00:00.000Z")).toBe("May 14, 2026");
    expect(
      formatEventDateRange([
        { startsAt: "2026-05-14T09:00:00.000Z" },
        { startsAt: "2026-05-14T09:00:00.000Z" },
      ]),
    ).toBe("May 14, 2026");
  });

  it("sorts multi-day event ranges before formatting", () => {
    expect(
      formatEventDateRange([
        { startsAt: "2026-05-16T09:00:00.000Z" },
        { startsAt: "2026-05-14T09:00:00.000Z" },
      ]),
    ).toBe("May 14, 2026 - May 16, 2026");
  });
});
