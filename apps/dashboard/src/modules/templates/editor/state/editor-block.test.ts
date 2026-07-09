import type { TemplateDocument } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import { blocksToDocument, documentToBlocks } from "./editor-block";

const counter = () => {
  let n = 0;
  return () => `b${n++}`;
};

const flatBriefing: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Travel" }],
    },
    { type: "attendee_details", attrs: {} },
    { type: "paragraph", content: [{ type: "text", text: "Body" }] },
  ],
};

describe("documentToBlocks", () => {
  it("normalizes a flat briefing into the section model and assigns ids", () => {
    const blocks = documentToBlocks(flatBriefing, "briefing_page", counter());
    expect(blocks[0]?.node.type).toBe("event_header");
    expect(blocks.map((block) => block.node.type)).toContain("section");
    expect(blocks.map((block) => block.id)).toEqual(
      blocks.map((_, index) => `b${index}`),
    );
  });

  it("section-wraps loose order-page content (spec 0032) and leaves order emails flat", () => {
    const orderDoc: TemplateDocument = {
      type: "doc",
      version: 1,
      content: [{ type: "paragraph" }],
    };
    const pageBlocks = documentToBlocks(orderDoc, "order_page", counter());
    expect(pageBlocks).toHaveLength(1);
    expect(pageBlocks[0]?.node.type).toBe("section");
    const emailBlocks = documentToBlocks(orderDoc, "order_email", counter());
    expect(emailBlocks).toHaveLength(1);
    expect(emailBlocks[0]?.node.type).toBe("paragraph");
  });
});

describe("blocksToDocument", () => {
  it("round-trips without leaking editor-local ids", () => {
    const blocks = documentToBlocks(flatBriefing, "briefing_page", counter());
    const document = blocksToDocument(blocks);
    expect(document.type).toBe("doc");
    expect(document.version).toBe(1);
    expect(document.content).toHaveLength(blocks.length);
    for (const node of document.content) {
      expect(node).not.toHaveProperty("id");
    }
  });
});
