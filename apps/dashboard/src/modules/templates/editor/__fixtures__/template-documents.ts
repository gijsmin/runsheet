import {
  emptyTemplateDocument,
  parseTemplateDocument,
  type TemplateDocument,
} from "@runsheet/validation";

/**
 * A canonical sample `TemplateDocument` shared by the block-editor stories.
 * Parsed through `parseTemplateDocument` so it stays a valid document by
 * construction. Exercises variable pills, a heading, a callout, and a dynamic
 * attendee-table block, so label resolution and placeholder rendering are
 * visible in the editor canvas.
 */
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
