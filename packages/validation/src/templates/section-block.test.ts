import { describe, expect, it } from "vitest";
import {
  createDefaultDocument,
  isBlockAllowedForType,
  templateDocumentSchema,
  templateTypeValues,
  validateAgainstTemplateDefinition,
  validateTemplateContent,
} from "../templates";

const ITEM = "11111111-1111-4111-8111-111111111111";

const doc = (content: unknown[]): unknown => ({
  type: "doc",
  version: 1,
  content,
});

const eventHeader = { type: "event_header", attrs: { showVenue: true } };
const attendeeDetails = {
  type: "attendee_details",
  attrs: {},
};
const emailButton = {
  type: "email_button",
  attrs: { label: "Confirm", style: "primary" },
};

const section = (
  attrs: Record<string, unknown>,
  content: unknown[] = [{ type: "paragraph" }],
): unknown => ({ type: "section", attrs, content });

// A condition known-valid for the attendee context (mirrors conditional.test.ts).
const assignedItemCondition = {
  source: "assignedItems",
  field: "item",
  operator: "has_assigned_item",
  value: { kind: "id", id: ITEM },
};

describe("section + event_header schema", () => {
  it("parses a section node", () => {
    expect(
      templateDocumentSchema.safeParse(
        doc([section({ showTitle: true, title: "Travel & access" })]),
      ).success,
    ).toBe(true);
  });

  it("parses an event_header node", () => {
    expect(templateDocumentSchema.safeParse(doc([eventHeader])).success).toBe(
      true,
    );
  });
});

describe("section content validation", () => {
  it("accepts a section in a briefing page", () => {
    expect(
      validateTemplateContent(
        doc([section({ showTitle: false })]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("accepts a section in an attendee email", () => {
    expect(
      validateTemplateContent(
        doc([section({ showTitle: false })]),
        "attendee_email",
      ).success,
    ).toBe(true);
  });

  it("allows sections on order pages (spec 0032) but not order emails", () => {
    // order_page allows sections; required-block validation is exercised in
    // validate-template-definition.test.ts (this path checks block allow-lists).
    expect(
      isBlockAllowedForType("section", "order_page"),
    ).toBe(true);
    expect(
      validateTemplateContent(
        doc([section({ showTitle: false })]),
        "order_email",
      ).success,
    ).toBe(false);
  });

  it("rejects a nested section", () => {
    expect(
      validateTemplateContent(
        doc([section({ showTitle: false }, [section({ showTitle: false })])]),
        "briefing_page",
      ).success,
    ).toBe(false);
  });

  it("rejects a system block inside a section", () => {
    expect(
      validateTemplateContent(
        doc([section({ showTitle: false }, [attendeeDetails])]),
        "briefing_page",
      ).success,
    ).toBe(false);
  });

  it("rejects a hybrid action block inside a section", () => {
    expect(
      validateTemplateContent(
        doc([section({ showTitle: false }, [emailButton])]),
        "attendee_email",
      ).success,
    ).toBe(false);
  });

  it("accepts text-structural content inside a section", () => {
    expect(
      validateTemplateContent(
        doc([
          section({ showTitle: true, title: "Parking" }, [
            { type: "paragraph" },
            { type: "heading", attrs: { level: 3 } },
            {
              type: "bulletList",
              content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
            },
          ]),
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("accepts a callout alert inside a section body", () => {
    expect(
      validateTemplateContent(
        doc([
          section({ showTitle: false }, [
            {
              type: "callout",
              attrs: { tone: "success" },
              content: [
                {
                  type: "heading",
                  attrs: { level: 3 },
                  content: [{ type: "text", text: "You are checked in" }],
                },
                { type: "paragraph" },
              ],
            },
          ]),
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("rejects a non-text block (image) inside a callout alert", () => {
    expect(
      validateTemplateContent(
        doc([
          section({ showTitle: false }, [
            {
              type: "callout",
              attrs: { tone: "info" },
              content: [{ type: "image", attrs: { fileId: ITEM } }],
            },
          ]),
        ]),
        "briefing_page",
      ).success,
    ).toBe(false);
  });

  it.each([
    ["image", { type: "image", attrs: { fileId: ITEM } }],
    [
      "nested callout",
      {
        type: "callout",
        attrs: { tone: "warning" },
        content: [{ type: "paragraph" }],
      },
    ],
    ["button", { type: "button", attrs: { label: "Open", style: "primary" } }],
  ])("rejects a %s inside a callout list item", (_label, child) => {
    expect(
      validateTemplateContent(
        doc([
          section({ showTitle: false }, [
            {
              type: "callout",
              attrs: { tone: "info" },
              content: [
                {
                  type: "bulletList",
                  content: [
                    {
                      type: "listItem",
                      content: [{ type: "paragraph" }, child],
                    },
                  ],
                },
              ],
            },
          ]),
        ]),
        "briefing_page",
      ).success,
    ).toBe(false);
  });

  it("rejects a standalone-only block (button) inside a section body", () => {
    expect(
      validateTemplateContent(
        doc([
          section({ showTitle: false }, [
            { type: "button", attrs: { label: "Open", style: "primary" } },
          ]),
        ]),
        "briefing_page",
      ).success,
    ).toBe(false);
  });

  it("accepts a divider inside a section body", () => {
    expect(
      validateTemplateContent(
        doc([
          section({ showTitle: true, title: "Travel & access" }, [
            { type: "paragraph" },
            { type: "divider" },
            { type: "paragraph" },
          ]),
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("accepts an inline image (with filename) inside a section body", () => {
    expect(
      validateTemplateContent(
        doc([
          section({ showTitle: true, title: "Travel & access" }, [
            { type: "paragraph" },
            {
              type: "image",
              attrs: { fileId: ITEM, filename: "south-gate-map.jpg" },
            },
            { type: "paragraph" },
          ]),
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("accepts a file download inside a section body", () => {
    expect(
      validateTemplateContent(
        doc([
          section({ showTitle: true, title: "Downloads" }, [
            { type: "paragraph" },
            {
              type: "file_download",
              attrs: { fileId: ITEM, label: "Travel & site map.pdf" },
            },
            { type: "paragraph" },
          ]),
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });
});

describe("section visibility (show / hide mode)", () => {
  it("accepts a show-mode rule", () => {
    expect(
      validateTemplateContent(
        doc([
          section({
            showTitle: false,
            visibility: {
              version: 1,
              mode: "show",
              logic: "all",
              conditions: [assignedItemCondition],
            },
          }),
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("accepts a hide-mode rule", () => {
    expect(
      validateTemplateContent(
        doc([
          section({
            showTitle: false,
            visibility: {
              version: 1,
              mode: "hide",
              logic: "any",
              conditions: [assignedItemCondition],
            },
          }),
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("accepts an omitted mode (defaults to show)", () => {
    expect(
      validateTemplateContent(
        doc([
          section({
            showTitle: false,
            visibility: {
              version: 1,
              logic: "all",
              conditions: [assignedItemCondition],
            },
          }),
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("rejects an off-catalog condition in section visibility", () => {
    expect(
      validateTemplateContent(
        doc([
          section({
            showTitle: false,
            visibility: {
              version: 1,
              logic: "all",
              conditions: [
                {
                  source: "order",
                  field: "reference",
                  operator: "equals",
                  value: { kind: "text", text: "x" },
                },
              ],
            },
          }),
        ]),
        "briefing_page",
      ).success,
    ).toBe(false);
  });
});

describe("default documents", () => {
  it("every type's default document passes definition validation", () => {
    for (const type of templateTypeValues) {
      const result = validateAgainstTemplateDefinition(
        createDefaultDocument(type),
        type,
      );
      expect(result.success, `${type} default document`).toBe(true);
    }
  });

  it("titles the default attendee email body sections", () => {
    const document = createDefaultDocument("attendee_email");
    // One reorderable email body: Intro section, required confirmation button,
    // Footer & instructions section (subject lives on templates.subject).
    expect(document.content.map((node) => node.type)).toEqual([
      "section",
      "email_button",
      "section",
    ]);
    const titles = document.content.flatMap((node) =>
      node.type === "section" ? [node.attrs.title] : [],
    );
    expect(titles).toEqual(["Intro", "Footer & instructions"]);
  });
});
