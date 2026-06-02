import { describe, expect, it } from "vitest";
import { buildGuestlistsPageModel } from "@/modules/guestlists/lib/guestlists-page-model";

const guestlists = [
  {
    id: "archived",
    name: "Archive",
    codePrefix: "ARC",
    status: "ARCHIVED",
    sortOrder: 2,
  },
  {
    id: "vip",
    name: "VIP",
    codePrefix: "VIP",
    status: "ACTIVE",
    sortOrder: 0,
  },
  {
    id: "press",
    name: "Press",
    codePrefix: "PRS",
    status: "ACTIVE",
    sortOrder: 1,
  },
] as const;

const fullCapabilities = {
  isArchived: false,
  guestlistsPerEventLimit: null,
  canCreatePermission: true,
  canUpdatePermission: true,
  canArchivePermission: true,
  canRestorePermission: true,
  canReorderPermission: true,
  canManageFieldsPermission: true,
};

describe("guestlists page model", () => {
  it("sorts rows, derives counts, selection, filter output and detail mode", () => {
    const model = buildGuestlistsPageModel({
      guestlists,
      routeState: { kind: "edit", guestlistId: "press", tab: "fields" },
      filter: "active",
      search: "p",
      fetching: false,
      capabilities: fullCapabilities,
    });

    expect(model.guestlists.map((guestlist) => guestlist.id)).toEqual([
      "vip",
      "press",
      "archived",
    ]);
    expect(model.filteredGuestlists.map((guestlist) => guestlist.id)).toEqual([
      "vip",
      "press",
    ]);
    expect(model.selectedGuestlist?.id).toBe("press");
    expect(model.activeGuestlistId).toBe("press");
    expect(model.detailMode.kind).toBe("edit");
    expect(model.activeTab).toBe("fields");
    expect(model.activeCount).toBe(2);
    expect(model.archivedCount).toBe(1);
    expect(model.hasGuestlists).toBe(true);
  });

  it("derives capability flags from permissions, event state, filters and limits", () => {
    const model = buildGuestlistsPageModel({
      guestlists,
      routeState: { kind: "list" },
      filter: "archived",
      search: "",
      fetching: false,
      capabilities: {
        ...fullCapabilities,
        guestlistsPerEventLimit: 2,
      },
    });

    expect(model.canCreate).toBe(false);
    expect(model.canUpdate).toBe(true);
    expect(model.canArchive).toBe(true);
    expect(model.canRestore).toBe(true);
    expect(model.canReorder).toBe(false);
    expect(model.viewOnly).toBe(false);
  });

  it("marks permissionless active events as view-only", () => {
    const model = buildGuestlistsPageModel({
      guestlists,
      routeState: { kind: "list" },
      filter: "all",
      search: "",
      fetching: false,
      capabilities: {
        isArchived: false,
        guestlistsPerEventLimit: null,
        canCreatePermission: false,
        canUpdatePermission: false,
        canArchivePermission: false,
        canRestorePermission: false,
        canReorderPermission: false,
        canManageFieldsPermission: false,
      },
    });

    expect(model.viewOnly).toBe(true);
    expect(model.canCreate).toBe(false);
    expect(model.canReorder).toBe(false);
  });
});
