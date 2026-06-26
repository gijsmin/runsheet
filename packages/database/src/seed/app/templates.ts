import {
  type BlockNode,
  type ButtonNode,
  type ButtonStyle,
  type CalloutNode,
  type CalloutTone,
  DEFAULT_TEMPLATE_STYLE,
  type DividerNode,
  type DynamicBlockNode,
  type HeadingLevel,
  type HeadingNode,
  type InlineNode,
  type ListItemNode,
  type ParagraphNode,
  type StaticButtonKind,
  TEMPLATE_DOCUMENT_VERSION,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
  type TextNode,
  type VariableNode,
} from "@runsheet/validation";
import type { Repositories } from "../../index";

// ---------------------------------------------------------------------------
// Content builders — produce the strict `TemplateDocument` node shapes. These
// store references only (variable `scope`/`key`); never resolved values.
// ---------------------------------------------------------------------------

const text = (value: string): TextNode => ({ type: "text", text: value });
const variable = (scope: string, key: string): VariableNode => ({
  type: "variable",
  attrs: { scope, key },
});
const paragraph = (...content: InlineNode[]): ParagraphNode => ({
  type: "paragraph",
  content,
});
const heading = (
  level: HeadingLevel,
  ...content: InlineNode[]
): HeadingNode => ({
  type: "heading",
  attrs: { level },
  content,
});
const listItem = (...content: BlockNode[]): ListItemNode => ({
  type: "listItem",
  content,
});
const bulletList = (...items: ListItemNode[]): BlockNode => ({
  type: "bulletList",
  content: items,
});
const orderedList = (...items: ListItemNode[]): BlockNode => ({
  type: "orderedList",
  content: items,
});
const callout = (tone: CalloutTone, ...content: BlockNode[]): CalloutNode => ({
  type: "callout",
  attrs: { tone },
  content,
});
const divider = (): DividerNode => ({ type: "divider" });
const button = (
  kind: StaticButtonKind,
  attrs: { label: string; style: ButtonStyle; href?: string },
): ButtonNode => ({ type: kind, attrs });
const dynamic = (
  kind: DynamicBlockNode["type"],
  attrs: Record<string, unknown>,
): DynamicBlockNode => ({ type: kind, attrs });
const doc = (...content: BlockNode[]): TemplateDocument => ({
  type: "doc",
  version: TEMPLATE_DOCUMENT_VERSION,
  content,
});

/** Builds a style configuration from the neutral default plus a few overrides. */
const style = (
  overrides: Partial<TemplateStyleConfiguration>,
): TemplateStyleConfiguration => ({ ...DEFAULT_TEMPLATE_STYLE, ...overrides });

// ---------------------------------------------------------------------------
// Template definitions — one realistic example per template type. Each passes
// `validateTemplateContent(content, type)` (covered by `templates.test.ts`).
// ---------------------------------------------------------------------------

export type DemoTemplateDefinition = {
  type: TemplateType;
  name: string;
  description: string;
  content: TemplateDocument;
  styleConfiguration: TemplateStyleConfiguration;
};

const briefingPage: DemoTemplateDefinition = {
  type: "briefing_page",
  name: "Arrival & access briefing",
  description: "On-site arrival instructions for crew and invited attendees.",
  content: doc(
    heading(2, text("Welcome to "), variable("event", "name")),
    paragraph(
      text("Hi "),
      variable("attendee", "firstName"),
      text(", here's everything you need for "),
      variable("event", "name"),
      text(" on "),
      variable("event", "date"),
      text(" at "),
      variable("event", "location"),
      text("."),
    ),
    paragraph(
      text("You're on the "),
      variable("guestlist", "name"),
      text(" list. Crew check-in opens at "),
      variable("guestlist", "callTime"),
      text("."),
    ),
    callout(
      "warning",
      paragraph(
        text(
          "Photo ID is mandatory. Entry is refused without a government-issued ID matching your registration name, ",
        ),
        variable("attendee", "fullName"),
        text("."),
      ),
    ),
    heading(3, text("Before you arrive")),
    bulletList(
      listItem(
        paragraph(
          text("Save this page — you'll show it at the accreditation desk."),
        ),
      ),
      listItem(
        paragraph(
          text("Questions? Email "),
          variable("event", "contactEmail"),
          text("."),
        ),
      ),
    ),
    heading(3, text("Your credential")),
    dynamic("credential_summary", {
      variant: "detailed",
      showCollectionPoint: true,
    }),
    paragraph(
      text("Collect your "),
      variable("credential", "name"),
      text(" at "),
      variable("credential", "collectionPoint"),
      text("."),
    ),
    heading(3, text("Items assigned to you")),
    paragraph(
      text("You have "),
      variable("assignedItems", "count"),
      text(" item(s) assigned for this event."),
    ),
    dynamic("assigned_items", { groupBy: "category", showStatus: true }),
    heading(3, text("Who else is on your list")),
    dynamic("attendee_table", {
      dataSource: "guestlist_attendees",
      renderMode: "row_per_attendee",
      sortBy: "name_asc",
      columns: ["name", "email", "status"],
      emptyBehavior: "show_message",
    }),
    divider(),
    paragraph(text("See you there!")),
  ),
  styleConfiguration: style({
    pageBackground: "#F4F3EF",
    accentColor: "#1E5C7E",
    contentWidth: 760,
    cardRadius: 16,
    paddingDensity: "comfortable",
  }),
};

const orderPage: DemoTemplateDefinition = {
  type: "order_page",
  name: "Partner merchandise order page",
  description:
    "Page for partners to submit event merchandise or credential requests.",
  content: doc(
    heading(
      2,
      text("Merchandise & credential orders for "),
      variable("event", "name"),
    ),
    paragraph(
      text("Hello "),
      variable("partner", "contactName"),
      text(" — use this page to submit "),
      variable("partner", "name"),
      text("'s requests for "),
      variable("event", "name"),
      text(" on "),
      variable("event", "date"),
      text("."),
    ),
    dynamic("order_deadline", { emphasis: "urgent" }),
    heading(3, text("How to order")),
    orderedList(
      listItem(paragraph(text("Review the available items below."))),
      listItem(paragraph(text("Enter the quantities your team needs."))),
      listItem(paragraph(text("Submit before the deadline."))),
    ),
    dynamic("partner_instructions", { showContact: true }),
    heading(3, text("Your order")),
    dynamic("order_summary", { showLineItems: true, showTotals: true }),
    dynamic("order_items_table", { columns: ["item", "quantity", "subtotal"] }),
    paragraph(
      text("Reference: "),
      variable("order", "reference"),
      text(" · Estimated total: "),
      variable("order", "total"),
    ),
    divider(),
    button("button", {
      label: "Submit order",
      style: "primary",
      href: "https://partners.example.com/orders",
    }),
    paragraph(
      text("Need help? Contact "),
      variable("event", "contactEmail"),
      text("."),
    ),
  ),
  styleConfiguration: style({
    pageBackground: "#F5F3FF",
    contentBackground: "#FFFFFF",
    accentColor: "#7C3AED",
    borderColor: "#E4DDF7",
    contentWidth: 820,
    cardRadius: 12,
  }),
};

const attendeeEmail: DemoTemplateDefinition = {
  type: "attendee_email",
  name: "Attendee confirmation email",
  description:
    "Confirmation email sent after an attendee is added or approved.",
  content: doc(
    heading(2, text("You're confirmed for "), variable("event", "name")),
    paragraph(text("Hi "), variable("attendee", "firstName"), text(",")),
    paragraph(
      text("Great news — your spot on the "),
      variable("guestlist", "name"),
      text(" list for "),
      variable("event", "name"),
      text(" on "),
      variable("event", "date"),
      text(" is confirmed."),
    ),
    dynamic("confirmation_details", {
      showEventDetails: true,
      showGuestlist: true,
    }),
    callout(
      "info",
      paragraph(
        text(
          "Keep this email handy — you'll need it, along with photo ID, at the accreditation desk.",
        ),
      ),
    ),
    heading(3, text("What's next")),
    bulletList(
      listItem(
        paragraph(
          text("Arrive at "),
          variable("event", "location"),
          text(" in good time."),
        ),
      ),
      listItem(
        paragraph(
          text("Bring photo ID matching "),
          variable("attendee", "fullName"),
          text("."),
        ),
      ),
    ),
    dynamic("credential_summary", {
      variant: "compact",
      showCollectionPoint: true,
    }),
    button("email_button", {
      label: "View your briefing",
      style: "primary",
      href: "https://app.example.com/briefing",
    }),
    divider(),
    paragraph(
      text("Questions? Just reply to this email or contact "),
      variable("event", "contactEmail"),
      text("."),
    ),
  ),
  styleConfiguration: style({
    pageBackground: "#EEF2F6",
    accentColor: "#0F766E",
    textColor: "#111827",
    contentWidth: 600,
    cardRadius: 8,
  }),
};

const orderEmail: DemoTemplateDefinition = {
  type: "order_email",
  name: "Partner order reminder email",
  description: "Reminder email for partners to complete or review an order.",
  content: doc(
    heading(
      2,
      text("Reminder: complete your "),
      variable("event", "name"),
      text(" order"),
    ),
    paragraph(text("Hi "), variable("partner", "contactName"), text(",")),
    paragraph(
      text("A quick reminder that "),
      variable("partner", "name"),
      text("'s order for "),
      variable("event", "name"),
      text(" is not yet complete."),
    ),
    dynamic("deadline_notice", { tone: "warning" }),
    callout(
      "warning",
      paragraph(
        text("Please review and confirm before "),
        variable("order", "deadline"),
        text(". After that we can't guarantee fulfilment."),
      ),
    ),
    heading(3, text("Order summary")),
    dynamic("order_summary", { showLineItems: true, showTotals: true }),
    paragraph(
      text("Reference "),
      variable("order", "reference"),
      text(" · Total "),
      variable("order", "total"),
    ),
    button("order_button", {
      label: "Review your order",
      style: "primary",
      href: "https://partners.example.com/orders",
    }),
    divider(),
    paragraph(
      text("Questions? Contact "),
      variable("event", "contactEmail"),
      text("."),
    ),
  ),
  styleConfiguration: style({
    pageBackground: "#FFF7ED",
    accentColor: "#C2410C",
    borderColor: "#FCD9B6",
    contentWidth: 600,
    cardRadius: 8,
  }),
};

/** Realistic demo templates seeded on the main showcase event. */
export const DEMO_TEMPLATE_DEFINITIONS: readonly DemoTemplateDefinition[] = [
  briefingPage,
  orderPage,
  attendeeEmail,
  orderEmail,
];

/**
 * Seeds the demo templates onto an event. Idempotent: a template whose
 * `(event, type, name)` already exists is skipped, so reruns are safe and never
 * duplicate or overwrite existing rows.
 */
export const seedAppTemplates = async (
  repos: Repositories,
  args: { workspaceId: string; eventId: string; createdBy: string },
): Promise<void> => {
  for (const def of DEMO_TEMPLATE_DEFINITIONS) {
    const existing = await repos.templates.findByEventTypeAndName({
      eventId: args.eventId,
      type: def.type,
      name: def.name,
    });
    if (existing) continue;
    await repos.templates.create({
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      type: def.type,
      name: def.name,
      description: def.description,
      content: def.content,
      styleConfiguration: def.styleConfiguration,
      createdBy: args.createdBy,
    });
  }
};

/**
 * Assigns the seeded briefing-page template to every guestlist on the event via
 * `template_assignments` (guestlist-level slot). Idempotent. Writes no legacy
 * briefing column (removed in 0038A) and no event-default assignment, so
 * `db:seed`/`db:reset` yields attendees whose briefing resolves through
 * `resolveTemplate`.
 */
export const seedBriefingAssignments = async (
  repos: Repositories,
  args: { workspaceId: string; eventId: string; createdBy: string },
): Promise<void> => {
  const briefing = await repos.templates.findByEventTypeAndName({
    eventId: args.eventId,
    type: "briefing_page",
    name: briefingPage.name,
  });
  if (!briefing) return;
  const guestlists = await repos.guestlists.listForEvent({
    eventId: args.eventId,
  });
  for (const guestlist of guestlists) {
    await repos.templateAssignments.upsertAssignmentBySlot({
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      templateType: "briefing_page",
      guestlistId: guestlist.id,
      segmentId: null,
      mode: "use_template",
      templateId: briefing.id,
      actorUserId: args.createdBy,
    });
  }
};
