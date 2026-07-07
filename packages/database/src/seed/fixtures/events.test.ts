import { describe, expect, it } from "vitest";
import { buildEventBlueprints } from "./events";

describe("seed event fixtures", () => {
  it("seeds Upclose with venue and show-day weekend", () => {
    const festival = buildEventBlueprints(
      new Date("2026-01-01T00:00:00Z"),
    ).find((event) => event.ref === "festival");

    expect(festival).toBeDefined();
    expect(festival?.name).toBe("Upclose 2026");
    expect(festival?.location).toBe("Spaarnwoude event terrain");
    const showDays = festival?.dates.filter((date) => date.isShowDay) ?? [];
    expect(showDays.map((date) => date.ref)).toEqual(["sat", "sun"]);
    expect(showDays.map((date) => date.startsAt.getDate())).toEqual([16, 17]);
    expect(showDays.map((date) => date.startsAt.getMonth())).toEqual([4, 4]);
    expect(showDays.map((date) => date.startsAt.getFullYear())).toEqual([
      2026, 2026,
    ]);
  });
});
