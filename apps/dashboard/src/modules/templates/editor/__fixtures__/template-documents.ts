import {
  emptyTemplateDocument,
  parseTemplateDocument,
  type TemplateDocument,
} from "@runsheet/validation";

/**
 * Canonical sample `TemplateDocument`s shared by the editor stories. Centralised
 * here (rather than inline per story) so a schema/shape change updates one place.
 * Each is parsed through `parseTemplateDocument` so it stays a valid document by
 * construction. The `MOCK_IMAGE_URLS` keys match the media `fileId`s the
 * image/file fixtures reference, so the canvas can render previews offline.
 */

/** A self-contained mock image (no network), keyed by the fixture file ids the
 *  stories use, so the canvas can render real images via `resolveImageUrl`. */
const MOCK_IMAGE_URL = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="280"><rect width="640" height="280" fill="#1E5C7E"/><text x="320" y="150" fill="#ffffff" font-family="sans-serif" font-size="28" text-anchor="middle">Sample image</text></svg>',
)}`;
export const MOCK_IMAGE_URLS: Record<string, string> = {
  "11111111-1111-4111-8111-111111111111": MOCK_IMAGE_URL,
  "22222222-2222-4222-8222-222222222222": MOCK_IMAGE_URL,
};

/** A briefing document exercising variable pills, a heading, and a dynamic
 *  attendee-table block — so label resolution and placeholder rendering are
 *  visible (the empty story can't show them). */
export const sampleBriefingDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [
        { type: "text", text: "Welcome to " },
        { type: "variable", attrs: { scope: "event", key: "name" } },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hi " },
        { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
        { type: "text", text: ", your credential is linked to " },
        { type: "variable", attrs: { scope: "attendee", key: "email" } },
        { type: "text", text: "." },
      ],
    },
    {
      type: "callout",
      attrs: { tone: "warning" },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Bring photo ID." }],
        },
      ],
    },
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
});

export const dividerDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Section one." }] },
    { type: "divider" },
    { type: "paragraph", content: [{ type: "text", text: "Section two." }] },
  ],
});

// Exercises every briefing_page block kind in one canvas — a reference surface
// for manually drag-reordering each kind and for visual review.
export const allBlockKindsDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Heading block" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Paragraph with " },
        { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
      ],
    },
    {
      type: "callout",
      attrs: { tone: "info" },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Callout body stays editable." }],
        },
      ],
    },
    { type: "button", attrs: { label: "Primary action", style: "primary" } },
    { type: "divider" },
    {
      type: "image",
      attrs: { fileId: "11111111-1111-4111-8111-111111111111", alt: "Image" },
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
      attrs: { href: "https://maps.example.com", label: "Map" },
    },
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
});

/** Image block authoring: a real (mock) image at normal + full width, plus an
 *  unresolved file id that falls back to the placeholder badge. */
export const imageDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Resized (280px), left-aligned:" }],
    },
    {
      type: "image",
      attrs: {
        fileId: "11111111-1111-4111-8111-111111111111",
        alt: "Crew",
        widthMode: "normal",
        alignment: "left",
        width: 280,
      },
    },
    { type: "paragraph", content: [{ type: "text", text: "Full width:" }] },
    {
      type: "image",
      attrs: {
        fileId: "11111111-1111-4111-8111-111111111111",
        alt: "Banner",
        widthMode: "full",
      },
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Unresolved id → placeholder:" }],
    },
    {
      type: "image",
      attrs: { fileId: "99999999-9999-4999-8999-999999999999", alt: "Missing" },
    },
  ],
});

/** "bleed" (edge-to-edge) width across the three positions that change its
 *  rendering: first block (bleeds over the top padding), mid-document
 *  (horizontal bleed only), and last block (bleeds over the bottom padding). */
export const bleedImageDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "image",
      attrs: {
        fileId: "11111111-1111-4111-8111-111111111111",
        alt: "Opening banner",
        widthMode: "bleed",
      },
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Edge to edge, mid-document:" }],
    },
    {
      type: "image",
      attrs: {
        fileId: "22222222-2222-4222-8222-222222222222",
        alt: "Mid banner",
        widthMode: "bleed",
      },
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Closing image bleeds to the bottom:" }],
    },
    {
      type: "image",
      attrs: {
        fileId: "11111111-1111-4111-8111-111111111111",
        alt: "Closing banner",
        widthMode: "bleed",
      },
    },
  ],
});

/** Inline link bubble bar: clicking into a link mark opens the Floating-UI bar
 *  to edit the URL, open, or remove it. */
export const linkDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Visit our documentation" }],
    },
  ],
});

/** A link mark INSIDE a callout: the link menu must win over the callout's block
 *  toolbar (only one contextual menu shows at a time). */
export const linkInCalloutDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "callout",
      attrs: { tone: "info" },
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "event schedule",
              marks: [
                {
                  type: "link",
                  attrs: { href: "https://schedule.example.com" },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
});

/** Regression: creating an inline link must not empty the document (the link mark
 *  stores only `href`), so a sibling image keeps its resolved preview. */
export const imageWithTextDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "image",
      attrs: {
        fileId: "11111111-1111-4111-8111-111111111111",
        alt: "Banner",
        widthMode: "full",
      },
    },
    { type: "paragraph", content: [{ type: "text", text: "Link this text" }] },
  ],
});

/** A conditional ("visibility rule") container wrapping ordinary blocks — the
 *  tinted box with a header summarising when it shows; the body stays editable. */
export const conditionalDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Arrival & access briefing" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Welcome — please read before you travel." },
      ],
    },
    {
      type: "conditional_content",
      attrs: { version: 1, logic: "all", conditions: [] },
      content: [
        {
          type: "callout",
          attrs: { tone: "info" },
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "Parking is in lot B. Show the QR code at the barrier.",
                },
              ],
            },
          ],
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "Spaces are not reserved." }],
        },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "What to bring: photo ID and confirmation." },
      ],
    },
  ],
});

/** A visibility rule with a real condition — the in-canvas header summarises it
 *  ("Item has Parking pass") using the resolved catalog, exercising end-to-end
 *  label resolution from a stored item reference. */
export const parkingConditionalDocument: TemplateDocument =
  parseTemplateDocument({
    type: "doc",
    version: emptyTemplateDocument().version,
    content: [
      {
        type: "conditional_content",
        attrs: {
          version: 1,
          logic: "all",
          conditions: [
            {
              source: "assignedItems",
              field: "item",
              operator: "has_assigned_item",
              value: { kind: "id", id: "11111111-1111-4111-8111-111111111111" },
            },
          ],
        },
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Your parking is in lot B." }],
          },
        ],
      },
    ],
  });
