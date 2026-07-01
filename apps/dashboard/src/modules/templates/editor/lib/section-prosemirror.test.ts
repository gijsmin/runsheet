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

  it("drops non-section-body nodes defensively", () => {
    const json = {
      type: "doc",
      content: [para("keep"), { type: "divider" }],
    } as unknown as JSONContent;
    expect(docToSectionContent(json).map((node) => node.type)).toEqual([
      "paragraph",
    ]);
  });

  it("round-trips an inline image (filename kept, null attrs stripped)", () => {
    const fileId = "11111111-1111-4111-8111-111111111111";
    const json = {
      type: "doc",
      content: [
        para("before"),
        {
          type: "image",
          attrs: {
            fileId,
            filename: "south-gate-map.jpg",
            alt: null,
            width: null,
            widthMode: null,
            alignment: null,
          },
        },
        para("after"),
      ],
    } as unknown as JSONContent;
    expect(docToSectionContent(json)).toEqual([
      para("before"),
      { type: "image", attrs: { fileId, filename: "south-gate-map.jpg" } },
      para("after"),
    ]);
  });

  it("strips editor-only image preview urls before persistence", () => {
    const fileId = "11111111-1111-4111-8111-111111111111";
    const json = {
      type: "doc",
      content: [
        {
          type: "image",
          attrs: {
            fileId,
            filename: "new-map.jpg",
            previewUrl: "http://localhost:9000/attendoor-dev/new-map.jpg",
          },
        },
      ],
    } as unknown as JSONContent;

    expect(docToSectionContent(json)).toEqual([
      { type: "image", attrs: { fileId, filename: "new-map.jpg" } },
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
