import { describe, expect, it } from "vitest";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import {
  getGuestlistDetailMode,
  guestlistActionWouldDiscardDetails,
} from "@/modules/guestlists/lib/guestlist-list-state";

describe("guestlist list state", () => {
  it("detects actions that would discard a dirty guestlist editor", () => {
    const editRoute = {
      kind: "edit",
      guestlistId: "guestlist-1",
      tab: "details",
    } as const;

    expect(
      guestlistActionWouldDiscardDetails({
        detailsDirty: false,
        routeState: editRoute,
        action: { kind: "close" },
      }),
    ).toBe(false);
    expect(
      guestlistActionWouldDiscardDetails({
        detailsDirty: true,
        routeState: editRoute,
        action: { kind: "select", guestlistId: "guestlist-1" },
      }),
    ).toBe(false);
    expect(
      guestlistActionWouldDiscardDetails({
        detailsDirty: true,
        routeState: editRoute,
        action: { kind: "select", guestlistId: "guestlist-2" },
      }),
    ).toBe(true);
    expect(
      guestlistActionWouldDiscardDetails({
        detailsDirty: true,
        routeState: { kind: "create", tab: "details" },
        action: { kind: "select", guestlistId: "guestlist-1" },
      }),
    ).toBe(true);
    expect(
      guestlistActionWouldDiscardDetails({
        detailsDirty: true,
        routeState: editRoute,
        action: { kind: "archive", guestlistId: "guestlist-1" },
      }),
    ).toBe(true);
  });

  it("builds the guestlist detail mode from route and selection state", () => {
    const guestlist = { id: "guestlist-1" } as GuestlistRecord;

    expect(
      getGuestlistDetailMode({
        routeState: { kind: "list" },
        selectedGuestlist: null,
        fetching: false,
        guestlistCount: 0,
      }),
    ).toEqual({ kind: "empty" });
    expect(
      getGuestlistDetailMode({
        routeState: { kind: "create", tab: "details" },
        selectedGuestlist: null,
        fetching: false,
        guestlistCount: 0,
      }),
    ).toEqual({ kind: "create" });
    expect(
      getGuestlistDetailMode({
        routeState: {
          kind: "edit",
          guestlistId: "guestlist-1",
          tab: "fields",
        },
        selectedGuestlist: guestlist,
        fetching: false,
        guestlistCount: 1,
      }),
    ).toEqual({ kind: "edit", guestlist });
    expect(
      getGuestlistDetailMode({
        routeState: {
          kind: "edit",
          guestlistId: "missing",
          tab: "details",
        },
        selectedGuestlist: null,
        fetching: true,
        guestlistCount: 0,
      }),
    ).toEqual({ kind: "empty" });
    expect(
      getGuestlistDetailMode({
        routeState: {
          kind: "edit",
          guestlistId: "missing",
          tab: "details",
        },
        selectedGuestlist: null,
        fetching: false,
        guestlistCount: 2,
      }),
    ).toEqual({ kind: "not-found" });
  });
});
