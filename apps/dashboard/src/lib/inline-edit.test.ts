import { describe, expect, it } from "vitest";
import {
  getInlineEditBlurAction,
  getInlineEditKeyAction,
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
