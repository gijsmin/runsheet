import { describe, expect, it } from "vitest";
import type { BlockNode, TemplateDocument } from "../templates";
import {
  normalizeTemplateDocument,
  validateTemplateContent,
} from "../templates";

const GUESTLIST = "44444444-4444-4444-8444-444444444444";

const docOf = (content: BlockNode[]): TemplateDocument => ({
  type: "doc",
  version: 1,
  content,
});

const heading = (text: string): BlockNode => ({
  type: "heading",
  attrs: { level: 2 },
  content: [{ type: "text", text }],
});
const paragraph = (text: string): BlockNode => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});

describe("normalizeTemplateDocument", () => {
  it("wraps loose top-level blocks into a titled section and adds the event header", () => {
    const result = normalizeTemplateDocument(
      docOf([heading("Travel & access"), paragraph("Body")]),
      "briefing_page",
    );

    expect(result.content[0]?.type).toBe("event_header");
    const section = result.content[1];
    expect(section?.type).toBe("section");
    if (section?.type === "section") {
      expect(section.attrs.title).toBe("Travel & access");
      expect(section.attrs.showTitle).toBe(true);
      expect(section.content[0]?.type).toBe("paragraph");
    }
  });

  it("keeps system blocks at top level and leaves the document valid", () => {
    const result = normalizeTemplateDocument(
      docOf([
        { type: "event_header", attrs: { showVenue: true } },
        { type: "attendee_details", attrs: { showCustomFields: true } },
        paragraph("Welcome"),
      ]),
      "briefing_page",
    );
    expect(result.content.map((node) => node.type)).toEqual([
      "event_header",
      "attendee_details",
      "section",
    ]);
    expect(validateTemplateContent(result, "briefing_page").success).toBe(true);
  });

  it("maps a top-level conditional_content into a section with visibility", () => {
    const result = normalizeTemplateDocument(
      docOf([
        {
          type: "conditional_content",
          attrs: {
            version: 1,
            logic: "all",
            conditions: [
              {
                source: "guestlist",
                field: "id",
                operator: "equals",
                value: { kind: "id", id: GUESTLIST },
              },
            ],
          },
          content: [paragraph("Members only")],
        },
      ]),
      "attendee_email",
    );

    const section = result.content[0];
    expect(section?.type).toBe("section");
    if (section?.type === "section") {
      expect(section.attrs.visibility?.logic).toBe("all");
      expect(section.attrs.visibility?.conditions).toHaveLength(1);
      expect(section.content[0]?.type).toBe("paragraph");
    }
    expect(
      result.content.some((node) => node.type === "conditional_content"),
    ).toBe(false);
  });

  it("is idempotent", () => {
    const once = normalizeTemplateDocument(
      docOf([
        heading("A"),
        paragraph("a"),
        { type: "divider" },
        paragraph("b"),
      ]),
      "briefing_page",
    );
    const twice = normalizeTemplateDocument(once, "briefing_page");
    expect(twice).toEqual(once);
  });

  it("pulls non-text editable blocks out to standalone top level", () => {
    const result = normalizeTemplateDocument(
      docOf([
        paragraph("intro"),
        {
          type: "callout",
          attrs: { tone: "info" },
          content: [paragraph("note")],
        },
        paragraph("outro"),
      ]),
      "attendee_email",
    );
    // The callout splits the run: section, standalone callout, section — never a
    // callout inside a section body.
    expect(result.content.map((node) => node.type)).toEqual([
      "section",
      "callout",
      "section",
    ]);
    expect(validateTemplateContent(result, "attendee_email").success).toBe(
      true,
    );
  });

  it("leaves order templates untouched (no sections)", () => {
    const orderDoc = docOf([heading("Order"), paragraph("body")]);
    expect(normalizeTemplateDocument(orderDoc, "order_page")).toEqual(orderDoc);
  });

  it("produces a definition-valid briefing document from a flat legacy document", () => {
    const result = normalizeTemplateDocument(
      docOf([
        { type: "attendee_details", attrs: { showCustomFields: true } },
        heading("Guest list"),
        paragraph("Bring ID"),
      ]),
      "briefing_page",
    );
    expect(validateTemplateContent(result, "briefing_page").success).toBe(true);
  });
});
