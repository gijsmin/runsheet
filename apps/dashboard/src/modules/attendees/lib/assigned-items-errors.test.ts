import { describe, expect, it } from "vitest";
import { AppError, type AppErrorCode } from "@/lib/app-error";
import {
  mapAssignedItemMutationErrorKey,
  mapChangeGuestlistItemErrorKey,
} from "@/modules/attendees/lib/assigned-items-errors";

const appError = (code: AppErrorCode, path?: string[]) =>
  new AppError({ code, message: code, path });

describe("mapAssignedItemMutationErrorKey", () => {
  it("maps date-required API errors to translated item copy", () => {
    expect(
      mapAssignedItemMutationErrorKey(
        appError("ASSIGNED_ITEM_DATE_REQUIRED" as AppErrorCode, [
          "eventDateId",
        ]),
      ),
    ).toBe("attendees.items.errors.dateRequired");
  });

  it("maps date-unavailable API errors to translated item copy", () => {
    expect(
      mapAssignedItemMutationErrorKey(
        appError("ASSIGNED_ITEM_DATE_UNAVAILABLE" as AppErrorCode, [
          "eventDateId",
        ]),
      ),
    ).toBe("attendees.items.errors.dateUnavailable");
  });

  it("maps guestlist API errors to translated item copy", () => {
    expect(
      mapAssignedItemMutationErrorKey(
        appError("ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE" as AppErrorCode, [
          "itemId",
        ]),
      ),
    ).toBe("attendees.items.errors.guestlistUnavailable");
  });

  it("maps an invalid status transition to translated item copy", () => {
    expect(
      mapAssignedItemMutationErrorKey(
        appError("ASSIGNED_ITEM_INVALID_TRANSITION" as AppErrorCode),
      ),
    ).toBe("attendees.items.errors.invalidTransition");
  });

  it("falls back to the generic assignment update error", () => {
    expect(mapAssignedItemMutationErrorKey(new Error("boom"))).toBe(
      "attendees.items.updateError",
    );
  });
});

describe("mapChangeGuestlistItemErrorKey", () => {
  it("maps assigned-item guestlist failures to change-guestlist copy", () => {
    expect(
      mapChangeGuestlistItemErrorKey(
        appError("ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE" as AppErrorCode, [
          "guestlistId",
        ]),
      ),
    ).toBe("attendees.changeGuestlist.itemUnavailable");
  });
});
