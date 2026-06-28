import { describe, expect, it } from "vitest";
import {
  type AudienceCondition,
  buildGuestlistAudienceConditions,
  summarizeVisibilityAudience,
} from "./visibility-audience";

const names = new Map([
  ["g1", "Artists"],
  ["g2", "Crew"],
]);

const guestlist = (id: string): AudienceCondition => ({
  source: "guestlist",
  field: "id",
  operator: "equals",
  value: { kind: "id", id },
});

describe("summarizeVisibilityAudience", () => {
  it("is everyone when there are no conditions", () => {
    expect(summarizeVisibilityAudience([], "all", names)).toEqual({
      kind: "everyone",
    });
  });

  it("names a single guestlist audience", () => {
    expect(
      summarizeVisibilityAudience([guestlist("g1")], "any", names),
    ).toEqual({ kind: "guestlists", names: ["Artists"] });
  });

  it("names multiple guestlists joined by OR (logic any)", () => {
    expect(
      summarizeVisibilityAudience(
        [guestlist("g1"), guestlist("g2")],
        "any",
        names,
      ),
    ).toEqual({ kind: "guestlists", names: ["Artists", "Crew"] });
  });

  it("is custom when multiple guestlists are combined with all (impossible audience)", () => {
    expect(
      summarizeVisibilityAudience(
        [guestlist("g1"), guestlist("g2")],
        "all",
        names,
      ),
    ).toEqual({ kind: "custom" });
  });

  it("is custom for non-guestlist conditions", () => {
    const status: AudienceCondition = {
      source: "attendee",
      field: "status",
      operator: "equals",
      value: { kind: "enum" },
    };
    expect(summarizeVisibilityAudience([status], "all", names)).toEqual({
      kind: "custom",
    });
  });

  it("is custom when a referenced guestlist no longer exists", () => {
    expect(
      summarizeVisibilityAudience([guestlist("missing")], "any", names),
    ).toEqual({ kind: "custom" });
  });
});

describe("buildGuestlistAudienceConditions", () => {
  it("builds a single guestlist-equals condition", () => {
    expect(buildGuestlistAudienceConditions("g1")).toEqual([
      {
        source: "guestlist",
        field: "id",
        operator: "equals",
        value: { kind: "id", id: "g1" },
      },
    ]);
  });
});
