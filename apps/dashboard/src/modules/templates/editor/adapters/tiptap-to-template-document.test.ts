import {
  TEMPLATE_DOCUMENT_VERSION,
  type TemplateDocument,
} from "@runsheet/validation";
import type { JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { templateDocumentToTiptapDoc } from "./template-document-to-tiptap";
import { tiptapDocToTemplateDocument } from "./tiptap-to-template-document";

// One node of every kind the editor produces, with marks and full image attrs,
// so the round-trip guards against drift between the Tiptap node shapes and the
// persisted TemplateDocument contract.
const sample: TemplateDocument = {
  type: "doc",
  version: TEMPLATE_DOCUMENT_VERSION,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Title" }],
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Hello ",
          marks: [{ type: "bold" }, { type: "italic" }, { type: "underline" }],
        },
        {
          type: "text",
          text: "site",
          marks: [{ type: "link", attrs: { href: "https://example.test" } }],
        },
        { type: "variable", attrs: { scope: "event", key: "name" } },
      ],
    },
    {
      type: "bulletList",
      content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
    },
    {
      type: "callout",
      attrs: { tone: "info" },
      content: [{ type: "paragraph" }],
    },
    {
      type: "button",
      attrs: { label: "Go", style: "primary", href: "https://example.test" },
    },
    { type: "divider" },
    {
      type: "image",
      attrs: {
        fileId: "11111111-1111-4111-8111-111111111111",
        alt: "Alt",
        width: 240,
        widthMode: "normal",
        alignment: "center",
      },
    },
    {
      type: "file_download",
      attrs: {
        fileId: "22222222-2222-4222-8222-222222222222",
        label: "Download",
      },
    },
    {
      type: "map_link",
      attrs: { href: "https://maps.example.test", label: "Map" },
    },
    {
      type: "link_block",
      attrs: { href: "https://example.test", label: "Link" },
    },
    {
      type: "conditional_content",
      attrs: { version: 1, logic: "all", conditions: [] },
      content: [{ type: "paragraph" }],
    },
  ],
};

describe("template document <-> tiptap adapters", () => {
  it("round-trips every node and mark kind without loss", () => {
    const tiptap = templateDocumentToTiptapDoc(sample);
    expect(tiptapDocToTemplateDocument(tiptap)).toEqual(sample);
  });

  it("strips Tiptap's null attrs and re-adds the document version", () => {
    const tiptapWithNulls: JSONContent = {
      type: "doc",
      content: [
        {
          type: "image",
          attrs: {
            fileId: "33333333-3333-4333-8333-333333333333",
            alt: null,
            width: null,
            widthMode: null,
            alignment: null,
          },
        },
      ],
    };
    expect(tiptapDocToTemplateDocument(tiptapWithNulls)).toEqual({
      type: "doc",
      version: TEMPLATE_DOCUMENT_VERSION,
      content: [
        {
          type: "image",
          attrs: { fileId: "33333333-3333-4333-8333-333333333333" },
        },
      ],
    });
  });

  it("round-trips a conditional with real conditions and a nested variable", () => {
    const doc: TemplateDocument = {
      type: "doc",
      version: TEMPLATE_DOCUMENT_VERSION,
      content: [
        {
          type: "conditional_content",
          attrs: {
            version: 1,
            logic: "any",
            conditions: [
              {
                source: "assignedItems",
                field: "item",
                operator: "has_assigned_item",
                value: {
                  kind: "id",
                  id: "11111111-1111-4111-8111-111111111111",
                },
              },
            ],
          },
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", text: "Hi " },
                {
                  type: "variable",
                  attrs: { scope: "attendee", key: "firstName" },
                },
              ],
            },
          ],
        },
      ],
    };
    expect(
      tiptapDocToTemplateDocument(templateDocumentToTiptapDoc(doc)),
    ).toEqual(doc);
  });

  it("round-trips a dynamic block with its full config", () => {
    const doc: TemplateDocument = {
      type: "doc",
      version: TEMPLATE_DOCUMENT_VERSION,
      content: [
        {
          type: "attendee_table",
          attrs: {
            dataSource: "guestlist_attendees",
            renderMode: "row_per_attendee",
            sortBy: "name_asc",
            columns: ["name", "email", "status"],
            emptyBehavior: "show_message",
          },
        },
      ],
    };
    expect(
      tiptapDocToTemplateDocument(templateDocumentToTiptapDoc(doc)),
    ).toEqual(doc);
  });

  it("round-trips a button with a variable destination", () => {
    const doc: TemplateDocument = {
      type: "doc",
      version: TEMPLATE_DOCUMENT_VERSION,
      content: [
        {
          type: "order_button",
          attrs: {
            label: "Pay now",
            style: "primary",
            variableHref: { scope: "order", key: "url" },
          },
        },
      ],
    };
    expect(
      tiptapDocToTemplateDocument(templateDocumentToTiptapDoc(doc)),
    ).toEqual(doc);
  });
});
