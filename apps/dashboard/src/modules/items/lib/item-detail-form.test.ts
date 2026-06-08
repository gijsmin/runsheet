import { describe, expect, it, vi } from "vitest";
import { AppError, type AppErrorCode } from "@/lib/app-error";
import type { ItemDraft } from "@/modules/items/components/types";
import {
  applyItemErrorsToForm,
  getInvalidItemDraftTab,
  itemDraftResolver,
  mapItemError,
  validateItemDraft,
} from "@/modules/items/lib/item-detail-form";
import { emptyItemDraft } from "@/modules/items/lib/item-settings-model";

const t = ((key: string) => key) as ReturnType<
  typeof import("@runsheet/i18n").useTranslation
>;

const baseDraft = (overrides: Partial<ItemDraft> = {}): ItemDraft => ({
  ...emptyItemDraft(),
  name: "Wristband",
  ...overrides,
});

describe("validateItemDraft", () => {
  it("returns no errors for a valid draft", () => {
    expect(validateItemDraft(baseDraft(), t)).toEqual({});
  });

  it("flags a missing name", () => {
    expect(validateItemDraft(baseDraft({ name: "   " }), t)).toMatchObject({
      name: "items.validation.nameRequired",
    });
  });

  it("flags dateScope='selected' with no chosen dates", () => {
    expect(
      validateItemDraft(
        baseDraft({ dateScope: "selected", selectedDateIds: [] }),
        t,
      ),
    ).toMatchObject({
      availability: "items.rules.availability.selectedRequired",
    });
  });

  it("accepts dateScope='selected' with at least one chosen date", () => {
    expect(
      validateItemDraft(
        baseDraft({ dateScope: "selected", selectedDateIds: ["d1"] }),
        t,
      ),
    ).toEqual({});
  });

  it("flags TOTAL with a null limit", () => {
    expect(
      validateItemDraft(
        baseDraft({ quantityLimitMode: "TOTAL", quantityLimit: null }),
        t,
      ),
    ).toMatchObject({
      quantityLimit: "items.rules.limits.totalRequired",
    });
  });

  it("flags TOTAL with a non-positive limit", () => {
    expect(
      validateItemDraft(
        baseDraft({ quantityLimitMode: "TOTAL", quantityLimit: 0 }),
        t,
      ),
    ).toMatchObject({
      quantityLimit: "items.rules.limits.totalRequired",
    });
  });

  it("accepts TOTAL with a positive limit", () => {
    expect(
      validateItemDraft(
        baseDraft({ quantityLimitMode: "TOTAL", quantityLimit: 5 }),
        t,
      ),
    ).toEqual({});
  });

  it("accepts PER_DATE with no entries (Decision A)", () => {
    expect(
      validateItemDraft(
        baseDraft({ quantityLimitMode: "PER_DATE", perDateLimits: [] }),
        t,
      ),
    ).toEqual({});
  });

  it("accepts PER_DATE with positive limits", () => {
    expect(
      validateItemDraft(
        baseDraft({
          quantityLimitMode: "PER_DATE",
          dateScope: "all",
          perDateLimits: [
            { eventDateId: "d1", limit: 5 },
            { eventDateId: "d2", limit: 3 },
          ],
        }),
        t,
      ),
    ).toEqual({});
  });

  it("rejects PER_DATE with a zero limit on an in-scope row", () => {
    expect(
      validateItemDraft(
        baseDraft({
          quantityLimitMode: "PER_DATE",
          dateScope: "all",
          perDateLimits: [{ eventDateId: "d1", limit: 0 }],
        }),
        t,
      ),
    ).toMatchObject({
      perDateLimits: "items.rules.limits.perDateInvalidZero",
    });
  });

  it("rejects PER_DATE with a negative limit", () => {
    expect(
      validateItemDraft(
        baseDraft({
          quantityLimitMode: "PER_DATE",
          dateScope: "all",
          perDateLimits: [{ eventDateId: "d1", limit: -3 }],
        }),
        t,
      ),
    ).toMatchObject({
      perDateLimits: "items.rules.limits.perDateInvalidValue",
    });
  });

  it("ignores invalid PER_DATE entries whose date is not in the selected scope", () => {
    expect(
      validateItemDraft(
        baseDraft({
          quantityLimitMode: "PER_DATE",
          dateScope: "selected",
          selectedDateIds: ["d1"],
          perDateLimits: [
            { eventDateId: "d1", limit: 5 },
            { eventDateId: "d2", limit: 0 },
          ],
        }),
        t,
      ),
    ).toEqual({});
  });

  it("still requires at least one selected date in PER_DATE with selected scope", () => {
    expect(
      validateItemDraft(
        baseDraft({
          quantityLimitMode: "PER_DATE",
          dateScope: "selected",
          selectedDateIds: [],
          perDateLimits: [],
        }),
        t,
      ),
    ).toMatchObject({
      availability: "items.rules.availability.selectedRequired",
    });
  });

  it("flags guestlistScope='selected' with no selected ids when attendees are assignable", () => {
    expect(
      validateItemDraft(
        baseDraft({
          assignableToAttendees: true,
          guestlistScope: "selected",
          selectedGuestlistIds: [],
        }),
        t,
      ),
    ).toMatchObject({
      guestlists: "items.rules.guestlists.selectedRequired",
    });
  });

  it("does not flag empty selected guestlists when attendees are not assignable", () => {
    expect(
      validateItemDraft(
        baseDraft({
          assignableToAttendees: false,
          guestlistScope: "selected",
          selectedGuestlistIds: [],
        }),
        t,
      ),
    ).toEqual({});
  });

  it("accepts guestlistScope='selected' with at least one chosen guestlist", () => {
    expect(
      validateItemDraft(
        baseDraft({
          assignableToAttendees: true,
          guestlistScope: "selected",
          selectedGuestlistIds: ["gl-1"],
        }),
        t,
      ),
    ).toEqual({});
  });
});

describe("mapItemError", () => {
  const appError = (code: AppErrorCode, path?: string[]) =>
    new AppError({ code, message: code, path });

  it("maps CONFLICT to a duplicate-name error (items only have one unique field)", () => {
    expect(mapItemError(appError("CONFLICT"), t)).toEqual({
      name: "items.errors.duplicateItemName",
    });
  });

  it("maps INVALID_INPUT.name to a name-required error", () => {
    expect(mapItemError(appError("INVALID_INPUT", ["name"]), t)).toEqual({
      name: "items.validation.nameRequired",
    });
  });

  it("falls back to the generic form error for other INVALID_INPUT paths", () => {
    expect(
      mapItemError(appError("INVALID_INPUT", ["quantityLimit"]), t),
    ).toEqual({ form: "items.errors.unknown" });
  });

  it("maps assigned-item date conflicts to the availability section", () => {
    expect(
      mapItemError(
        appError("ASSIGNED_ITEM_DATE_REQUIRED" as AppErrorCode, [
          "eventDateIds",
        ]),
        t,
      ),
    ).toEqual({
      availability: "items.errors.assignedItemDateRequired",
    });
  });

  it("maps assigned-item guestlist conflicts to the guestlists section", () => {
    expect(
      mapItemError(
        appError("ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE" as AppErrorCode, [
          "guestlistIds",
        ]),
        t,
      ),
    ).toEqual({
      guestlists: "items.errors.assignedItemGuestlistUnavailable",
    });
  });

  it("maps assigned-item scope conflicts to a form-level error", () => {
    expect(
      mapItemError(
        appError("ASSIGNED_ITEM_SCOPE_UNAVAILABLE" as AppErrorCode, [
          "assignmentScope",
        ]),
        t,
      ),
    ).toEqual({
      form: "items.errors.assignedItemScopeUnavailable",
    });
  });

  it("falls back to the generic form error for a non-AppError", () => {
    expect(mapItemError(new Error("boom"), t)).toEqual({
      form: "items.errors.unknown",
    });
  });
});

describe("itemDraftResolver", () => {
  it("returns the values and empty errors for a valid draft", async () => {
    const resolver = itemDraftResolver(t);
    const draft = baseDraft();
    const result = await resolver(draft, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    expect(result.values).toEqual(draft);
    expect(result.errors).toEqual({});
  });

  it("emits a manual RHF error when the name is empty", async () => {
    const resolver = itemDraftResolver(t);
    const result = await resolver(baseDraft({ name: "" }), undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    expect(result.values).toEqual({});
    expect(result.errors.name).toEqual({
      type: "manual",
      message: "items.validation.nameRequired",
    });
  });

  it("surfaces rule errors via the root key so submit is blocked", async () => {
    const resolver = itemDraftResolver(t);
    const result = await resolver(
      baseDraft({ quantityLimitMode: "TOTAL", quantityLimit: null }),
      undefined,
      { fields: {}, shouldUseNativeValidation: false },
    );
    expect(result.values).toEqual({});
    expect(result.errors.root).toEqual({
      type: "manual",
      message: "items.rules.limits.totalRequired",
    });
  });

  it("surfaces per-date errors via the root key so submit is blocked", async () => {
    const resolver = itemDraftResolver(t);
    const result = await resolver(
      baseDraft({
        quantityLimitMode: "PER_DATE",
        dateScope: "all",
        perDateLimits: [{ eventDateId: "d1", limit: 0 }],
      }),
      undefined,
      { fields: {}, shouldUseNativeValidation: false },
    );
    expect(result.values).toEqual({});
    expect(result.errors.root).toEqual({
      type: "manual",
      message: "items.rules.limits.perDateInvalidZero",
    });
  });
});

describe("getInvalidItemDraftTab", () => {
  const invalidErrors = (
    errors: Record<string, unknown>,
  ): Parameters<typeof getInvalidItemDraftTab>[0] =>
    errors as Parameters<typeof getInvalidItemDraftTab>[0];

  it("switches to the rules tab for root rule-validation errors", () => {
    expect(
      getInvalidItemDraftTab(
        invalidErrors({
          root: {
            type: "manual",
            message: "items.rules.limits.totalRequired",
          },
        }),
      ),
    ).toBe("rules");
  });

  it("keeps focus on details when the name field is invalid", () => {
    expect(
      getInvalidItemDraftTab(
        invalidErrors({
          name: {
            type: "manual",
            message: "items.validation.nameRequired",
          },
          root: {
            type: "manual",
            message: "items.rules.limits.totalRequired",
          },
        }),
      ),
    ).toBeNull();
  });
});

describe("applyItemErrorsToForm", () => {
  it("forwards a name error as a server error on the name field", () => {
    const setError = vi.fn();
    applyItemErrorsToForm(
      { setError } as unknown as Parameters<typeof applyItemErrorsToForm>[0],
      { name: "n" },
    );
    expect(setError).toHaveBeenCalledWith("name", {
      type: "server",
      message: "n",
    });
  });

  it("forwards a form error to the root key", () => {
    const setError = vi.fn();
    applyItemErrorsToForm(
      { setError } as unknown as Parameters<typeof applyItemErrorsToForm>[0],
      { form: "f" },
    );
    expect(setError).toHaveBeenCalledWith("root", {
      type: "server",
      message: "f",
    });
  });

  it("forwards rules-tab errors to the root key", () => {
    const setError = vi.fn();
    applyItemErrorsToForm(
      { setError } as unknown as Parameters<typeof applyItemErrorsToForm>[0],
      { availability: "a", guestlists: "g" },
    );
    expect(setError).toHaveBeenCalledWith("root", {
      type: "server",
      message: "a",
    });
  });

  it("does nothing when given an empty errors object", () => {
    const setError = vi.fn();
    applyItemErrorsToForm(
      { setError } as unknown as Parameters<typeof applyItemErrorsToForm>[0],
      {},
    );
    expect(setError).not.toHaveBeenCalled();
  });
});
