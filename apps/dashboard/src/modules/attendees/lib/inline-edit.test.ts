import { describe, expect, it } from "vitest";
import {
  getInlineCommit,
  type InlineEditState,
  initialInlineEditState,
  inlineEditReducer,
  inlineTextValueEquals,
  validateInlineEmail,
  validateInlineName,
} from "./inline-edit";

describe("initialInlineEditState", () => {
  it("starts in read mode seeded with the stored value", () => {
    expect(initialInlineEditState("Ada")).toEqual({
      mode: "read",
      draft: "Ada",
      errorKey: null,
    });
  });
});

describe("inlineEditReducer", () => {
  const read: InlineEditState<string> = initialInlineEditState("Ada");

  it("start enters edit mode seeded with the current value", () => {
    expect(inlineEditReducer(read, { type: "start", value: "Ada" })).toEqual({
      mode: "edit",
      draft: "Ada",
      errorKey: null,
    });
  });

  it("change updates the draft and clears the error while editing", () => {
    const editing: InlineEditState<string> = {
      mode: "edit",
      draft: "Ad",
      errorKey: "attendees.formErrors.nameRequired",
    };
    expect(
      inlineEditReducer(editing, { type: "change", value: "Ada" }),
    ).toEqual({ mode: "edit", draft: "Ada", errorKey: null });
  });

  it("change is ignored in read mode (no spurious draft churn)", () => {
    expect(inlineEditReducer(read, { type: "change", value: "Grace" })).toBe(
      read,
    );
  });

  it("cancel restores the passed-in stored value and returns to read", () => {
    const editing: InlineEditState<string> = {
      mode: "edit",
      draft: "Grace",
      errorKey: "attendees.formErrors.nameTooLong",
    };
    expect(
      inlineEditReducer(editing, { type: "cancel", value: "Ada" }),
    ).toEqual({ mode: "read", draft: "Ada", errorKey: null });
  });

  it("clearError drops the error without leaving edit mode", () => {
    const editing: InlineEditState<string> = {
      mode: "edit",
      draft: "Grace",
      errorKey: "attendees.formErrors.emailInvalid",
    };
    expect(inlineEditReducer(editing, { type: "clearError" })).toEqual({
      mode: "edit",
      draft: "Grace",
      errorKey: null,
    });
  });

  it("clearError is a no-op when there is no error", () => {
    const editing: InlineEditState<string> = {
      mode: "edit",
      draft: "Grace",
      errorKey: null,
    };
    expect(inlineEditReducer(editing, { type: "clearError" })).toBe(editing);
  });
});

describe("getInlineCommit", () => {
  const validate = (draft: string) =>
    draft.trim().length === 0
      ? ({ ok: false, errorKey: "attendees.formErrors.nameRequired" } as const)
      : ({ ok: true, value: draft.trim() } as const);
  const equals = (a: string, b: string) => a === b;

  it("no-ops when the normalized draft equals the stored value", () => {
    expect(
      getInlineCommit({ draft: " Ada ", stored: "Ada", validate, equals }),
    ).toEqual({ kind: "noop" });
  });

  it("returns invalid with the error key and does not save", () => {
    expect(
      getInlineCommit({ draft: "   ", stored: "Ada", validate, equals }),
    ).toEqual({
      kind: "invalid",
      errorKey: "attendees.formErrors.nameRequired",
    });
  });

  it("saves the normalized value when changed and valid", () => {
    expect(
      getInlineCommit({ draft: " Grace ", stored: "Ada", validate, equals }),
    ).toEqual({ kind: "save", value: "Grace" });
  });
});

describe("inlineTextValueEquals", () => {
  it("treats null and empty string as equal (cleared-empty optional is a no-op)", () => {
    expect(inlineTextValueEquals(null, "")).toBe(true);
    expect(inlineTextValueEquals("", null)).toBe(true);
    expect(inlineTextValueEquals(null, null)).toBe(true);
  });

  it("compares non-empty strings exactly", () => {
    expect(inlineTextValueEquals("Ada", "Ada")).toBe(true);
    expect(inlineTextValueEquals("Ada", "Grace")).toBe(false);
    expect(inlineTextValueEquals("ada@example.com", null)).toBe(false);
  });
});

describe("validateInlineName", () => {
  it("requires a non-empty trimmed name", () => {
    expect(validateInlineName("   ")).toEqual({
      ok: false,
      errorKey: "attendees.formErrors.nameRequired",
    });
  });

  it("rejects an overlong name", () => {
    expect(validateInlineName("x".repeat(121))).toEqual({
      ok: false,
      errorKey: "attendees.formErrors.nameTooLong",
    });
  });

  it("trims and accepts a valid name", () => {
    expect(validateInlineName("  Ada Lovelace ")).toEqual({
      ok: true,
      value: "Ada Lovelace",
    });
  });
});

describe("validateInlineEmail", () => {
  it("normalizes a cleared email to null (optional clears the field)", () => {
    expect(validateInlineEmail("   ")).toEqual({ ok: true, value: null });
  });

  it("rejects a malformed email", () => {
    expect(validateInlineEmail("nope")).toEqual({
      ok: false,
      errorKey: "attendees.formErrors.emailInvalid",
    });
  });

  it("trims and accepts a valid email", () => {
    expect(validateInlineEmail("  ada@example.com ")).toEqual({
      ok: true,
      value: "ada@example.com",
    });
  });
});
