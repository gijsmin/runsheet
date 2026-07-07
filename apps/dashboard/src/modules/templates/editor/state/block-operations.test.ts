import type { BlockNode } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  duplicateBlock,
  insertAfter,
  moveBlock,
  removeBlock,
  reorderByIds,
  replaceNode,
} from "./block-operations";
import type { EditorBlock } from "./editor-block";

const block = (id: string, node: BlockNode): EditorBlock => ({ id, node });
const section = (id: string): EditorBlock =>
  block(id, {
    type: "section",
    attrs: { showTitle: false },
    content: [{ type: "paragraph" }],
  });
const eventHeader = (id: string): EditorBlock =>
  block(id, { type: "event_header", attrs: { showVenue: true } });
const attendeeDetails = (id: string): EditorBlock =>
  block(id, { type: "attendee_details", attrs: {} });

const briefing = "briefing_page" as const;

describe("replaceNode", () => {
  it("replaces the matching block's node", () => {
    const blocks = [section("a"), section("b")];
    const next: BlockNode = {
      type: "section",
      attrs: { showTitle: true, title: "X" },
      content: [{ type: "paragraph" }],
    };
    const result = replaceNode(blocks, "b", next);
    expect(result[1]?.node).toBe(next);
    expect(result[0]).toBe(blocks[0]);
  });
});

describe("insertAfter", () => {
  it("inserts after the given id", () => {
    const blocks = [section("a"), section("b")];
    const result = insertAfter(blocks, "a", section("c"));
    expect(result.map((b) => b.id)).toEqual(["a", "c", "b"]);
  });
  it("appends when afterId is null or unknown", () => {
    const blocks = [section("a")];
    expect(insertAfter(blocks, null, section("c")).map((b) => b.id)).toEqual([
      "a",
      "c",
    ]);
    expect(insertAfter(blocks, "zzz", section("d")).map((b) => b.id)).toEqual([
      "a",
      "d",
    ]);
  });
});

describe("removeBlock", () => {
  it("removes an editable section", () => {
    const blocks = [eventHeader("h"), attendeeDetails("d"), section("s")];
    expect(removeBlock(blocks, "s", briefing).map((b) => b.id)).toEqual([
      "h",
      "d",
    ]);
  });
  it("is a no-op (same ref) for a non-removable system/required block", () => {
    const blocks = [eventHeader("h"), section("s")];
    expect(removeBlock(blocks, "h", briefing)).toBe(blocks);
    expect(removeBlock(blocks, "d-required", briefing)).toBe(blocks);
  });
});

describe("duplicateBlock", () => {
  it("duplicates an editable section with a fresh id and deep clone", () => {
    const blocks = [section("a")];
    const result = duplicateBlock(blocks, "a", "copy", briefing);
    expect(result.map((b) => b.id)).toEqual(["a", "copy"]);
    expect(result[1]?.node).not.toBe(result[0]?.node);
    expect(result[1]?.node).toEqual(result[0]?.node);
  });
  it("is a no-op for a non-duplicateable system block", () => {
    const blocks = [attendeeDetails("d")];
    expect(duplicateBlock(blocks, "d", "copy", briefing)).toBe(blocks);
  });
});

describe("moveBlock", () => {
  it("swaps two movable sections", () => {
    const blocks = [
      eventHeader("h"),
      attendeeDetails("d"),
      section("s1"),
      section("s2"),
    ];
    expect(moveBlock(blocks, "s2", "up", briefing).map((b) => b.id)).toEqual([
      "h",
      "d",
      "s2",
      "s1",
    ]);
  });
  it("keeps the event header pinned at the top", () => {
    const blocks = [eventHeader("h"), section("s")];
    expect(moveBlock(blocks, "h", "down", briefing)).toBe(blocks);
  });
  it("does not move another block above the event header", () => {
    const blocks = [eventHeader("h"), attendeeDetails("d"), section("s")];
    expect(moveBlock(blocks, "d", "up", briefing)).toBe(blocks);
  });
  it("is a no-op at the boundaries", () => {
    const blocks = [section("s1"), section("s2")];
    expect(moveBlock(blocks, "s1", "up", briefing)).toBe(blocks);
    expect(moveBlock(blocks, "s2", "down", briefing)).toBe(blocks);
  });
});

describe("reorderByIds", () => {
  it("reorders to match the provided id order", () => {
    const blocks = [section("a"), section("b"), section("c")];
    expect(reorderByIds(blocks, ["c", "a", "b"]).map((b) => b.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });
  it("appends blocks omitted from the order", () => {
    const blocks = [section("a"), section("b")];
    expect(reorderByIds(blocks, ["b"]).map((b) => b.id)).toEqual(["b", "a"]);
  });
  it("keeps non-movable blocks anchored when a template type is provided", () => {
    const blocks = [eventHeader("h"), attendeeDetails("d"), section("s")];
    expect(
      reorderByIds(blocks, ["s", "d", "h"], briefing).map((b) => b.id),
    ).toEqual(["h", "s", "d"]);
  });
});
