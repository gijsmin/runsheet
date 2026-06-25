import { describe, expect, it } from "vitest";
import type { SelectedBlock } from "../core/editor-state";
import {
  isComplexBlock,
  isConfigurableSelection,
  isSimpleConfigurableBlock,
} from "./block-classification";

const block = (
  kind: string,
  selectionType: SelectedBlock["selectionType"],
): SelectedBlock => ({ kind, pos: 1, attrs: {}, selectionType });

describe("isComplexBlock", () => {
  it("is true for dynamic render-time blocks", () => {
    expect(isComplexBlock("attendee_table")).toBe(true);
    expect(isComplexBlock("order_summary")).toBe(true);
  });

  it("is false for static blocks", () => {
    expect(isComplexBlock("callout")).toBe(false);
    expect(isComplexBlock("paragraph")).toBe(false);
  });
});

describe("isSimpleConfigurableBlock", () => {
  it("is true for inline-configurable static blocks", () => {
    expect(isSimpleConfigurableBlock("callout")).toBe(true);
    expect(isSimpleConfigurableBlock("button")).toBe(true);
    expect(isSimpleConfigurableBlock("image")).toBe(true);
  });

  it("is false for dynamic blocks and non-configurable text containers", () => {
    expect(isSimpleConfigurableBlock("attendee_table")).toBe(false);
    expect(isSimpleConfigurableBlock("bulletList")).toBe(false);
  });
});

describe("isConfigurableSelection", () => {
  it("returns false without a selection", () => {
    expect(isConfigurableSelection(null)).toBe(false);
  });

  it("opens for dynamic blocks only on a node selection", () => {
    expect(isConfigurableSelection(block("attendee_table", "node"))).toBe(true);
    expect(isConfigurableSelection(block("attendee_table", "text"))).toBe(
      false,
    );
  });

  it("opens for atom/static blocks only on a node selection", () => {
    expect(isConfigurableSelection(block("button", "node"))).toBe(true);
    expect(isConfigurableSelection(block("image", "node"))).toBe(true);
    expect(isConfigurableSelection(block("divider", "node"))).toBe(true);
  });

  it("opens for a callout on either a node or a text selection", () => {
    expect(isConfigurableSelection(block("callout", "node"))).toBe(true);
    expect(isConfigurableSelection(block("callout", "text"))).toBe(true);
  });

  it("stays quiet for normal paragraph/heading text editing", () => {
    expect(isConfigurableSelection(block("paragraph", "text"))).toBe(false);
    expect(isConfigurableSelection(block("heading", "text"))).toBe(false);
  });

  it("allows an explicit node selection of a paragraph/heading", () => {
    expect(isConfigurableSelection(block("paragraph", "node"))).toBe(true);
    expect(isConfigurableSelection(block("heading", "node"))).toBe(true);
  });

  it("ignores unconfigurable nodes (lists)", () => {
    expect(isConfigurableSelection(block("bulletList", "node"))).toBe(false);
    expect(isConfigurableSelection(block("listItem", "text"))).toBe(false);
  });

  it("opens for an inline variable node selection", () => {
    expect(isConfigurableSelection(block("variable", "node"))).toBe(true);
    // A cursor next to a variable (text) must not open it.
    expect(isConfigurableSelection(block("variable", "text"))).toBe(false);
  });
});
