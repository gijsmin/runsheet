import { describe, expect, it } from "vitest";
import { resolveGuestlistDetailAccess } from "@/modules/guestlists/lib/guestlist-detail-access";

describe("resolveGuestlistDetailAccess", () => {
  it("enables create edits and footer actions when create permission is available", () => {
    expect(
      resolveGuestlistDetailAccess({
        modeKind: "create",
        status: null,
        formSubmitting: false,
        eventArchived: false,
        viewOnly: false,
        canCreate: true,
        canUpdate: false,
        canArchive: false,
        canRestore: false,
      }),
    ).toEqual({
      isArchivedGuestlist: false,
      detailsDisabled: false,
      canMutateSelectedGuestlist: true,
    });
  });

  it("keeps archived guestlist details read-only while allowing restore actions", () => {
    expect(
      resolveGuestlistDetailAccess({
        modeKind: "edit",
        status: "ARCHIVED",
        formSubmitting: false,
        eventArchived: false,
        viewOnly: false,
        canCreate: false,
        canUpdate: true,
        canArchive: false,
        canRestore: true,
      }),
    ).toEqual({
      isArchivedGuestlist: true,
      detailsDisabled: true,
      canMutateSelectedGuestlist: true,
    });
  });

  it("disables edits and mutation actions when the event is archived", () => {
    expect(
      resolveGuestlistDetailAccess({
        modeKind: "edit",
        status: "ACTIVE",
        formSubmitting: false,
        eventArchived: true,
        viewOnly: false,
        canCreate: false,
        canUpdate: true,
        canArchive: true,
        canRestore: false,
      }),
    ).toMatchObject({
      detailsDisabled: true,
      canMutateSelectedGuestlist: false,
    });
  });

  it("suppresses edit actions in view-only mode", () => {
    expect(
      resolveGuestlistDetailAccess({
        modeKind: "edit",
        status: "ACTIVE",
        formSubmitting: false,
        eventArchived: false,
        viewOnly: true,
        canCreate: false,
        canUpdate: true,
        canArchive: true,
        canRestore: false,
      }),
    ).toMatchObject({
      detailsDisabled: true,
      canMutateSelectedGuestlist: false,
    });
  });
});
