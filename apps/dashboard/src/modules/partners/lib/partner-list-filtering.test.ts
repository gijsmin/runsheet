import { describe, expect, it } from "vitest";
import {
  countPartnerStatuses,
  filterPartnerRowsByTab,
  sortPartnerRows,
} from "@/modules/partners/lib/partner-list-filtering";
import type { PartnerListRow } from "@/modules/partners/lib/partner-row-model";

const row = (
  id: string,
  name: string,
  status: "ACTIVE" | "ARCHIVED",
): PartnerListRow => ({
  id,
  name,
  type: "AGENCY",
  status,
  websiteHost: null,
  website: null,
  emailDomain: null,
  updatedAt: "2026-05-28T10:00:00.000Z",
  activeContactCount: 0,
  primaryContact: null,
});

const rows: PartnerListRow[] = [
  row("p1", "Northstar", "ACTIVE"),
  row("p2", "StageGrid", "ACTIVE"),
  row("p3", "Vanguard", "ARCHIVED"),
];

describe("countPartnerStatuses", () => {
  it("derives active/archived/all counts from the bounded set", () => {
    expect(countPartnerStatuses(rows)).toEqual({
      active: 2,
      archived: 1,
      all: 3,
    });
  });

  it("returns zeros for an empty set", () => {
    expect(countPartnerStatuses([])).toEqual({
      active: 0,
      archived: 0,
      all: 0,
    });
  });
});

describe("filterPartnerRowsByTab", () => {
  it("filters to active rows", () => {
    expect(filterPartnerRowsByTab(rows, "active").map((r) => r.id)).toEqual([
      "p1",
      "p2",
    ]);
  });

  it("filters to archived rows", () => {
    expect(filterPartnerRowsByTab(rows, "archived").map((r) => r.id)).toEqual([
      "p3",
    ]);
  });

  it("returns every row for the all tab", () => {
    expect(filterPartnerRowsByTab(rows, "all")).toHaveLength(3);
  });
});

describe("sortPartnerRows", () => {
  it("sorts by name case-insensitively, stable on id", () => {
    const sorted = sortPartnerRows([
      row("p2", "stagegrid", "ACTIVE"),
      row("p1", "Northstar", "ACTIVE"),
    ]);
    expect(sorted.map((r) => r.name)).toEqual(["Northstar", "stagegrid"]);
  });
});
