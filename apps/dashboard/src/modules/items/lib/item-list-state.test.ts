import { describe, expect, it } from "vitest";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import {
  canReorderItemList,
  getItemDetailMode,
  itemActionWouldDiscardDetails,
} from "./item-list-state";

describe("item list state", () => {
  it("gates reorder to editable active-list views", () => {
    expect(
      canReorderItemList({
        filter: "active",
        isArchivedEvent: false,
        canReorder: true,
      }),
    ).toBe(true);
    expect(
      canReorderItemList({
        filter: "all",
        isArchivedEvent: false,
        canReorder: true,
      }),
    ).toBe(false);
    expect(
      canReorderItemList({
        filter: "active",
        isArchivedEvent: true,
        canReorder: true,
      }),
    ).toBe(false);
  });

  it("detects actions that would discard a dirty item editor", () => {
    const editRoute = {
      kind: "edit",
      itemId: "item-1",
      tab: "details",
    } as const;

    expect(
      itemActionWouldDiscardDetails({
        detailsDirty: false,
        routeState: editRoute,
        action: { kind: "close" },
      }),
    ).toBe(false);
    expect(
      itemActionWouldDiscardDetails({
        detailsDirty: true,
        routeState: editRoute,
        action: { kind: "select", itemId: "item-1" },
      }),
    ).toBe(false);
    expect(
      itemActionWouldDiscardDetails({
        detailsDirty: true,
        routeState: editRoute,
        action: { kind: "select", itemId: "item-2" },
      }),
    ).toBe(true);
    expect(
      itemActionWouldDiscardDetails({
        detailsDirty: true,
        routeState: { kind: "create", tab: "details" },
        action: { kind: "select", itemId: "item-1" },
      }),
    ).toBe(true);
    expect(
      itemActionWouldDiscardDetails({
        detailsDirty: true,
        routeState: editRoute,
        action: { kind: "archive", itemId: "item-1" },
      }),
    ).toBe(true);
  });

  it("builds the item detail mode from route and selection state", () => {
    const item = { id: "item-1" } as ItemRecord;

    expect(
      getItemDetailMode({
        routeState: { kind: "list" },
        selectedItem: null,
        fetching: false,
        itemCount: 0,
      }),
    ).toEqual({ kind: "empty" });
    expect(
      getItemDetailMode({
        routeState: { kind: "create", tab: "rules" },
        selectedItem: null,
        fetching: false,
        itemCount: 0,
      }),
    ).toEqual({ kind: "create" });
    expect(
      getItemDetailMode({
        routeState: { kind: "edit", itemId: "item-1", tab: "details" },
        selectedItem: item,
        fetching: false,
        itemCount: 1,
      }),
    ).toEqual({ kind: "edit", item });
    expect(
      getItemDetailMode({
        routeState: { kind: "edit", itemId: "missing", tab: "details" },
        selectedItem: null,
        fetching: true,
        itemCount: 0,
      }),
    ).toEqual({ kind: "empty" });
    expect(
      getItemDetailMode({
        routeState: { kind: "edit", itemId: "missing", tab: "details" },
        selectedItem: null,
        fetching: false,
        itemCount: 2,
      }),
    ).toEqual({ kind: "not-found" });
  });
});
