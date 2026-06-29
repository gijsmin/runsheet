import type { ConditionalAttrs } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import type { ConditionSourceGroup } from "../registries/template-condition-catalog";
import {
  audienceNames,
  buildGuestlistVisibility,
  getGuestlistOptions,
  joinNames,
  readAudience,
} from "./section-visibility";

const CATALOG: ConditionSourceGroup[] = [
  {
    source: "guestlist",
    label: "Guestlist",
    fields: [
      {
        source: "guestlist",
        field: "id",
        label: "Guestlist",
        operators: [],
        valueOptions: [
          { value: "gl-artists", label: "Artists" },
          { value: "gl-crew", label: "Crew" },
        ],
      },
    ],
  },
];

const guestlist = (id: string): ConditionalAttrs => ({
  version: 1,
  mode: "show",
  logic: "any",
  conditions: [
    {
      source: "guestlist",
      field: "id",
      operator: "equals",
      value: { kind: "id", id },
    },
  ],
});

describe("getGuestlistOptions", () => {
  it("extracts guestlist options from the catalog", () => {
    expect(getGuestlistOptions(CATALOG).map((o) => o.value)).toEqual([
      "gl-artists",
      "gl-crew",
    ]);
  });
});

describe("readAudience", () => {
  it("treats no rule as everyone", () => {
    expect(readAudience(undefined)).toEqual({ kind: "everyone" });
    expect(readAudience({ version: 1, logic: "all", conditions: [] })).toEqual({
      kind: "everyone",
    });
  });

  it("reads a single guestlist rule", () => {
    expect(readAudience(guestlist("gl-artists"))).toEqual({
      kind: "guestlists",
      ids: ["gl-artists"],
    });
  });

  it("reads a multi-guestlist (any) rule", () => {
    expect(
      readAudience(buildGuestlistVisibility(["gl-artists", "gl-crew"])),
    ).toEqual({ kind: "guestlists", ids: ["gl-artists", "gl-crew"] });
  });

  it("treats a hide-mode or non-guestlist rule as custom", () => {
    expect(readAudience({ ...guestlist("gl-artists"), mode: "hide" })).toEqual({
      kind: "custom",
    });
    expect(
      readAudience({
        version: 1,
        logic: "all",
        conditions: [
          {
            source: "attendee",
            field: "status",
            operator: "equals",
            value: { kind: "enum", value: "approved" },
          },
        ],
      }),
    ).toEqual({ kind: "custom" });
  });
});

describe("buildGuestlistVisibility", () => {
  it("returns undefined for no guestlists (everyone)", () => {
    expect(buildGuestlistVisibility([])).toBeUndefined();
  });
  it("builds an any-of guestlist rule", () => {
    const built = buildGuestlistVisibility(["a", "b"]);
    expect(built?.logic).toBe("any");
    expect(built?.conditions).toHaveLength(2);
  });
});

describe("audienceNames + joinNames", () => {
  it("resolves names and joins them", () => {
    const names = audienceNames(
      ["gl-artists", "gl-crew"],
      getGuestlistOptions(CATALOG),
    );
    expect(names).toEqual(["Artists", "Crew"]);
    expect(joinNames(names)).toBe("Artists and Crew");
    expect(joinNames(["Artists"])).toBe("Artists");
  });
});
