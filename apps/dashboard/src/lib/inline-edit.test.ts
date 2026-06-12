import { describe, expect, it } from "vitest";
import {
  getInlineCommit,
  getInlineEditBlurAction,
  getInlineEditKeyAction,
  initialInlineEditState,
  inlineEditReducer,
  inlineTextValueEquals,
} from "@/lib/inline-edit";

describe("getInlineEditKeyAction", () => {
  it("saves single-line edits on Enter", () => {
    expect(
      getInlineEditKeyAction({
        key: "Enter",
        multiline: false,
        ctrlKey: false,
        metaKey: false,
      }),
    ).toBe("save");
  });

  it("leaves textarea Enter alone unless Cmd/Ctrl is pressed", () => {
    expect(
      getInlineEditKeyAction({
        key: "Enter",
        multiline: true,
        ctrlKey: false,
        metaKey: false,
      }),
    ).toBe("none");
    expect(
      getInlineEditKeyAction({
        key: "Enter",
        multiline: true,
        ctrlKey: true,
        metaKey: false,
      }),
    ).toBe("save");
    expect(
      getInlineEditKeyAction({
        key: "Enter",
        multiline: true,
        ctrlKey: false,
        metaKey: true,
      }),
    ).toBe("save");
  });

  it("cancels on Escape", () => {
    expect(
      getInlineEditKeyAction({
        key: "Escape",
        multiline: true,
        ctrlKey: false,
        metaKey: false,
      }),
    ).toBe("cancel");
  });
});

describe("getInlineEditBlurAction", () => {
  it("maps supported blur behaviors to explicit edit actions", () => {
    expect(getInlineEditBlurAction("save")).toBe("save");
    expect(getInlineEditBlurAction("cancel")).toBe("cancel");
    expect(getInlineEditBlurAction("none")).toBe("none");
  });
});

describe("inlineTextValueEquals", () => {
  it("treats null and empty string as equal (no redundant commit)", () => {
    expect(inlineTextValueEquals(null, "")).toBe(true);
    expect(inlineTextValueEquals("", null)).toBe(true);
    expect(inlineTextValueEquals(null, null)).toBe(true);
  });

  it("compares non-empty values exactly", () => {
    expect(inlineTextValueEquals("a", "a")).toBe(true);
    expect(inlineTextValueEquals("a", "b")).toBe(false);
    expect(inlineTextValueEquals("a", null)).toBe(false);
  });
});

describe("inlineEditReducer", () => {
  const read = initialInlineEditState("x");

  it("start enters edit mode seeded with the value", () => {
    expect(inlineEditReducer(read, { type: "start", value: "x" })).toEqual({
      mode: "edit",
      draft: "x",
      errorKey: null,
    });
  });

  it("change updates the draft in edit mode and is a no-op in read mode", () => {
    const editing = inlineEditReducer(read, { type: "start", value: "x" });
    expect(inlineEditReducer(editing, { type: "change", value: "y" })).toEqual({
      mode: "edit",
      draft: "y",
      errorKey: null,
    });
    // Ignored (and identity-preserving) while still in read mode.
    expect(inlineEditReducer(read, { type: "change", value: "y" })).toBe(read);
  });

  it("setError keeps edit + tags the error; clearError drops it", () => {
    const editing = inlineEditReducer(read, { type: "start", value: "x" });
    const errored = inlineEditReducer(editing, {
      type: "setError",
      errorKey: "bad",
    });
    expect(errored).toEqual({ mode: "edit", draft: "x", errorKey: "bad" });
    expect(inlineEditReducer(errored, { type: "clearError" })).toEqual({
      mode: "edit",
      draft: "x",
      errorKey: null,
    });
  });

  it("cancel returns to read mode with the restored stored value", () => {
    const editing = inlineEditReducer(read, { type: "start", value: "y" });
    expect(inlineEditReducer(editing, { type: "cancel", value: "x" })).toEqual({
      mode: "read",
      draft: "x",
      errorKey: null,
    });
  });
});

describe("getInlineCommit", () => {
  const validate = (draft: string) =>
    draft.trim() === ""
      ? ({ ok: false, errorKey: "required" } as const)
      : ({ ok: true, value: draft.trim() } as const);
  const equals = (next: string, stored: string) => next === stored;

  it("returns invalid + error key when validation fails", () => {
    expect(
      getInlineCommit({ draft: "  ", stored: "x", validate, equals }),
    ).toEqual({
      kind: "invalid",
      errorKey: "required",
    });
  });

  it("returns noop when the normalized value equals the stored value", () => {
    expect(
      getInlineCommit({ draft: " x ", stored: "x", validate, equals }),
    ).toEqual({
      kind: "noop",
    });
  });

  it("returns save with the normalized value when it changed", () => {
    expect(
      getInlineCommit({ draft: " y ", stored: "x", validate, equals }),
    ).toEqual({
      kind: "save",
      value: "y",
    });
  });
});
