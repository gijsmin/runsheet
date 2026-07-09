import { describe, expect, it } from "vitest";
import type { BlockNode, TemplateDocument } from "../templates";
import {
  normalizeTemplateDocument,
  parseTemplateDocument,
  stripRemovedBlockKinds,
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
        { type: "attendee_details", attrs: {} },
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

  it("keeps existing top-level dividers standalone while grouping text", () => {
    const result = normalizeTemplateDocument(
      docOf([
        heading("A"),
        paragraph("a"),
        { type: "divider" },
        paragraph("b"),
      ]),
      "briefing_page",
    );

    expect(result.content.map((node) => node.type)).toEqual([
      "event_header",
      "section",
      "divider",
      "section",
    ]);
  });

  it("absorbs callout alerts into section bodies", () => {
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
    expect(result.content.map((node) => node.type)).toEqual(["section"]);
    const section = result.content[0];
    expect(section?.type).toBe("section");
    if (section?.type === "section") {
      expect(section.content.map((node) => node.type)).toEqual([
        "paragraph",
        "callout",
        "paragraph",
      ]);
    }
    expect(validateTemplateContent(result, "attendee_email").success).toBe(
      true,
    );
  });

  it("section-wraps order pages (spec 0032) and leaves order emails untouched", () => {
    const orderDoc = docOf([heading("Order"), paragraph("body")]);
    const normalized = normalizeTemplateDocument(orderDoc, "order_page");
    expect(normalized.content.every((node) => node.type === "section")).toBe(
      true,
    );
    expect(normalizeTemplateDocument(orderDoc, "order_email")).toEqual(
      orderDoc,
    );
  });

  it("produces a definition-valid briefing document from a flat legacy document", () => {
    const result = normalizeTemplateDocument(
      docOf([
        { type: "attendee_details", attrs: {} },
        heading("Guest list"),
        paragraph("Bring ID"),
      ]),
      "briefing_page",
    );
    expect(validateTemplateContent(result, "briefing_page").success).toBe(true);
  });
});

describe("stripRemovedBlockKinds + parse migration", () => {
  it("drops removed dynamic blocks and keeps valid siblings", () => {
    const stripped = stripRemovedBlockKinds({
      type: "doc",
      version: 1,
      content: [
        { type: "paragraph", content: [{ type: "text", text: "hi" }] },
        { type: "attendee_table", attrs: {} },
        { type: "credential_summary", attrs: {} },
        { type: "confirmation_details", attrs: {} },
        {
          type: "link_block",
          attrs: { href: "https://example.com", label: "Legacy link" },
        },
        { type: "event_header", attrs: { showVenue: true } },
      ],
    }) as { content: { type: string }[] };
    expect(stripped.content.map((node) => node.type)).toEqual([
      "paragraph",
      "event_header",
    ]);
  });

  it("recurses into conditional_content bodies", () => {
    const stripped = stripRemovedBlockKinds({
      type: "doc",
      version: 1,
      content: [
        {
          type: "conditional_content",
          attrs: {},
          content: [
            { type: "credential_summary", attrs: {} },
            { type: "paragraph", content: [{ type: "text", text: "keep" }] },
          ],
        },
      ],
    }) as { content: { content: { type: string }[] }[] };
    expect(stripped.content[0]?.content.map((node) => node.type)).toEqual([
      "paragraph",
    ]);
  });

  it("strips legacy hybrid action targets and removed order buttons at the parse boundary", () => {
    const parsed = parseTemplateDocument({
      type: "doc",
      version: 1,
      content: [
        {
          type: "email_button",
          attrs: {
            label: "Confirm attendance",
            style: "primary",
            href: "https://legacy.example/confirm",
          },
        },
        {
          type: "order_button",
          attrs: {
            label: "Open worksheet",
            style: "primary",
            variableHref: { scope: "order", key: "portalUrl" },
          },
        },
      ],
    });
    expect(parsed.content).toEqual([
      {
        type: "email_button",
        attrs: { label: "Confirm attendance", style: "primary" },
      },
    ]);
  });

  it("strips unknown attendee-details attrs without losing known config", () => {
    const parsed = parseTemplateDocument({
      type: "doc",
      version: 1,
      content: [
        {
          type: "attendee_details",
          attrs: {
            heading: "General information",
            extra: true,
          },
        },
      ],
    });
    expect(parsed.content[0]).toMatchObject({
      type: "attendee_details",
      attrs: { heading: "General information" },
    });
    expect(JSON.stringify(parsed)).not.toContain("extra");
  });

  it("salvages a persisted doc with a removed block instead of emptying it", () => {
    const parsed = parseTemplateDocument({
      type: "doc",
      version: 1,
      content: [
        { type: "paragraph", content: [{ type: "text", text: "intro" }] },
        { type: "confirmation_details", attrs: { showEventDetails: true } },
      ],
    });
    expect(parsed.content.map((node) => node.type)).toEqual(["paragraph"]);
    // The original intro text survives — proves it salvaged, not collapsed to
    // the empty fallback (which is also a single paragraph).
    expect(JSON.stringify(parsed)).toContain("intro");
  });

  it("leaves a clean document unchanged", () => {
    const raw = {
      type: "doc",
      version: 1,
      content: [{ type: "paragraph", content: [{ type: "text", text: "ok" }] }],
    };
    expect(stripRemovedBlockKinds(raw)).toEqual(raw);
  });
});
