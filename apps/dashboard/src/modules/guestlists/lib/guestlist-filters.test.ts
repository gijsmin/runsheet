import { describe, expect, it } from "vitest";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import { filterGuestlists } from "@/modules/guestlists/lib/guestlist-filters";

const guestlist = (
  overrides: Pick<GuestlistRecord, "id" | "name" | "codePrefix" | "status">,
): GuestlistRecord =>
  ({
    sortOrder: 0,
    customFields: [],
    ...overrides,
  }) as unknown as GuestlistRecord;

describe("filterGuestlists", () => {
  const guestlists = [
    guestlist({
      id: "vip",
      name: "VIP Guests",
      codePrefix: "VIP",
      status: "ACTIVE",
    }),
    guestlist({
      id: "crew",
      name: "Tour Crew",
      codePrefix: "CRW",
      status: "ACTIVE",
    }),
    guestlist({
      id: "press",
      name: "Press",
      codePrefix: "PRS",
      status: "ARCHIVED",
    }),
  ];

  it("filters by status and case-insensitive name or prefix search", () => {
    expect(filterGuestlists(guestlists, "active", "crw")).toEqual([
      guestlists[1],
    ]);
    expect(filterGuestlists(guestlists, "archived", "press")).toEqual([
      guestlists[2],
    ]);
    expect(filterGuestlists(guestlists, "all", "VIP")).toEqual([guestlists[0]]);
  });
});
