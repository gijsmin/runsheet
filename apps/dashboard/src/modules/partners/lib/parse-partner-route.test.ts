import { describe, expect, it } from "vitest";
import {
  DEFAULT_PARTNERS_LIST_SEARCH,
  parsePartnersDrawerRoute,
  parsePartnersListSearch,
} from "@/modules/partners/lib/parse-partner-route";

describe("parsePartnersListSearch", () => {
  it("falls back to defaults for empty input", () => {
    expect(parsePartnersListSearch({})).toEqual(DEFAULT_PARTNERS_LIST_SEARCH);
  });

  it("reads valid search, status, and type", () => {
    expect(
      parsePartnersListSearch({
        search: "northstar",
        status: "archived",
        type: "SECURITY",
      }),
    ).toEqual({ search: "northstar", status: "archived", type: "SECURITY" });
  });

  it("rejects unknown status and type values", () => {
    expect(parsePartnersListSearch({ status: "bogus", type: "NOPE" })).toEqual(
      DEFAULT_PARTNERS_LIST_SEARCH,
    );
  });

  it("accepts the q alias for search", () => {
    expect(parsePartnersListSearch({ q: "crew" }).search).toBe("crew");
  });
});

describe("parsePartnersDrawerRoute", () => {
  it("returns list when no segment is present", () => {
    expect(parsePartnersDrawerRoute({})).toEqual({ kind: "list" });
  });

  it("returns create for the new segment", () => {
    expect(parsePartnersDrawerRoute({ drawerSegment: "new" })).toEqual({
      kind: "create",
    });
  });

  it("returns a partner detail target", () => {
    expect(parsePartnersDrawerRoute({ drawerSegment: "ptr_1" })).toEqual({
      kind: "partner",
      partnerId: "ptr_1",
      tab: "details",
    });
  });

  it("returns the activity tab", () => {
    expect(
      parsePartnersDrawerRoute({
        drawerSegment: "ptr_1",
        drawerDetailSegment: "activity",
      }),
    ).toEqual({ kind: "partner", partnerId: "ptr_1", tab: "activity" });
  });

  it("returns the contacts tab", () => {
    expect(
      parsePartnersDrawerRoute({
        drawerSegment: "ptr_1",
        drawerDetailSegment: "contacts",
      }),
    ).toEqual({ kind: "partner", partnerId: "ptr_1", tab: "contacts" });
  });

  it("returns edit partner mode", () => {
    expect(
      parsePartnersDrawerRoute({
        drawerSegment: "ptr_1",
        drawerDetailSegment: "edit",
      }),
    ).toEqual({ kind: "editPartner", partnerId: "ptr_1" });
  });

  it("returns create contact mode", () => {
    expect(
      parsePartnersDrawerRoute({
        drawerSegment: "ptr_1",
        drawerDetailSegment: "contacts",
        drawerTabSegment: "new",
      }),
    ).toEqual({ kind: "createContact", partnerId: "ptr_1" });
  });

  it("returns edit contact mode", () => {
    expect(
      parsePartnersDrawerRoute({
        drawerSegment: "ptr_1",
        drawerDetailSegment: "contacts",
        drawerTabSegment: "pc_1",
      }),
    ).toEqual({
      kind: "editContact",
      partnerId: "ptr_1",
      contactId: "pc_1",
    });
  });

  it("falls back to list for unknown detail segments", () => {
    expect(
      parsePartnersDrawerRoute({
        drawerSegment: "ptr_1",
        drawerDetailSegment: "bogus",
      }),
    ).toEqual({ kind: "list" });
  });
});
