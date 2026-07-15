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

  it("anchors Northside to the seed run: build-up yesterday, Show Day 1 covering now, Show Day 2 tomorrow", () => {
    const now = new Date(2026, 6, 15, 14, 30);
    const northside = buildEventBlueprints(now).find(
      (event) => event.ref === "northside",
    );

    expect(northside).toBeDefined();
    expect(northside?.name).toBe("Northside Summer Festival");
    const [buildup, show1, show2] = northside?.dates ?? [];
    expect(buildup?.name).toBe("Build-up Day 2");
    expect(buildup?.startsAt.getDate()).toBe(14);
    expect(show1?.name).toBe("Show Day 1");
    expect(show1?.startsAt.getTime()).toBeLessThan(now.getTime());
    expect(show1?.endsAt.getTime()).toBeGreaterThan(now.getTime());
    expect(show2?.name).toBe("Show Day 2");
    expect(show2?.startsAt.getDate()).toBe(16);
    expect(northside?.guestlists.map((gl) => [gl.name, gl.color])).toEqual([
      ["Crew", "#4673d7"],
      ["Guests", "#775ed4"],
      ["Artists", "#c3609a"],
      ["VIP", "#cd9843"],
      ["Volunteers", "#4c9c87"],
    ]);
  });
});
