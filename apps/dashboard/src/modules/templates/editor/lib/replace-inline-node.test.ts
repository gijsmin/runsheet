import type { BlockNode, VariableNode } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import { replaceInlineNode } from "./replace-inline-node";

const variable = (scope: string, key: string): VariableNode => ({
  type: "variable",
  attrs: { scope, key },
});

describe("replaceInlineNode", () => {
  it("replaces a variable inside a paragraph", () => {
    const target = variable("attendee", "firstName");
    const blocks: BlockNode[] = [
      { type: "paragraph", content: [{ type: "text", text: "Hi " }, target] },
    ];
    expect(
      replaceInlineNode(blocks, target, variable("attendee", "lastName")),
    ).toEqual([
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Hi " },
          { type: "variable", attrs: { scope: "attendee", key: "lastName" } },
        ],
      },
    ]);
  });

  it("replaces a variable nested in a list item", () => {
    const target = variable("event", "location");
    const blocks: BlockNode[] = [
      {
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Arrive at " }, target],
              },
            ],
          },
        ],
      },
    ];
    const result = replaceInlineNode(blocks, target, variable("event", "name"));
    const list = result[0];
    const para =
      list?.type === "bulletList" ? list.content[0]?.content[0] : undefined;
    const inline = para?.type === "paragraph" ? para.content?.[1] : undefined;
    expect(inline).toEqual({
      type: "variable",
      attrs: { scope: "event", key: "name" },
    });
  });

  it("returns the same array reference when the target isn't found", () => {
    const blocks: BlockNode[] = [
      { type: "paragraph", content: [{ type: "text", text: "x" }] },
    ];
    expect(
      replaceInlineNode(blocks, variable("a", "b"), variable("c", "d")),
    ).toBe(blocks);
  });

  it("leaves the other variables untouched (by reference)", () => {
    const keep = variable("event", "name");
    const target = variable("attendee", "firstName");
    const blocks: BlockNode[] = [
      {
        type: "paragraph",
        content: [keep, { type: "text", text: " " }, target],
      },
    ];
    const result = replaceInlineNode(
      blocks,
      target,
      variable("attendee", "lastName"),
    );
    const para = result[0];
    expect(para?.type === "paragraph" ? para.content?.[0] : null).toBe(keep);
  });
});
