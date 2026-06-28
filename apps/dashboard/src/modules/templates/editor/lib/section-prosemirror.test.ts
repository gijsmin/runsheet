import type { BlockNode } from "@runsheet/validation";
import type { JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import {
  docToSectionContent,
  sectionContentToDoc,
} from "./section-prosemirror";

const para = (text: string): BlockNode => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});

describe("sectionContentToDoc", () => {
  it("wraps content in a doc", () => {
    const doc = sectionContentToDoc([para("hi")]);
    expect(doc.type).toBe("doc");
    expect(doc.content).toHaveLength(1);
  });

  it("seeds an empty body with a paragraph", () => {
    expect(sectionContentToDoc([]).content).toEqual([{ type: "paragraph" }]);
  });
});

describe("docToSectionContent", () => {
  it("strips Tiptap null attrs", () => {
    const json = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "x", marks: null }],
        },
      ],
    } as unknown as JSONContent;
    const [node] = docToSectionContent(json);
    expect(node).toEqual({
      type: "paragraph",
      content: [{ type: "text", text: "x" }],
    });
  });

  it("drops non-text-structural nodes defensively", () => {
    const json = {
      type: "doc",
      content: [para("keep"), { type: "image", attrs: { fileId: "x" } }],
    } as unknown as JSONContent;
    expect(docToSectionContent(json).map((node) => node.type)).toEqual([
      "paragraph",
    ]);
  });

  it("round-trips text content (incl. marks + variables)", () => {
    const content: BlockNode[] = [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "Title" }],
      },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "bold", marks: [{ type: "bold" }] },
          { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
        ],
      },
    ];
    const roundTripped = docToSectionContent({
      type: "doc",
      content: content,
    } as unknown as JSONContent);
    expect(roundTripped).toEqual(content);
  });
});
