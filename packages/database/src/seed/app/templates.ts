import {
  type BlockNode,
  type ButtonNode,
  type ButtonStyle,
  type CalloutNode,
  type CalloutTone,
  type ConditionalAttrs,
  DEFAULT_TEMPLATE_STYLE,
  type DividerNode,
  type DynamicBlockNode,
  type HeadingLevel,
  type HeadingNode,
  type InlineNode,
  type ListItemNode,
  type Mark,
  type ParagraphNode,
  type SectionNode,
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
const bold = (value: string): TextNode => ({
  type: "text",
  text: value,
  marks: [{ type: "bold" } satisfies Mark],
});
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
const linkBlock = (href: string, label: string): BlockNode => ({
  type: "link_block",
  attrs: { href, label },
});
const eventHeader = (): DynamicBlockNode => ({
  type: "event_header",
  attrs: { showVenue: true },
});
const section = (
  attrs: { title?: string; showTitle: boolean; visibility?: ConditionalAttrs },
  ...content: BlockNode[]
): SectionNode => ({ type: "section", attrs, content });
const doc = (...content: BlockNode[]): TemplateDocument => ({
  type: "doc",
  version: TEMPLATE_DOCUMENT_VERSION,
  content,
});

/** A visibility example: shown only to approved attendees (no runtime ids). */
const approvedOnly: ConditionalAttrs = {
  version: 1,
  mode: "show",
  logic: "all",
  conditions: [
    {
      source: "attendee",
      field: "status",
      operator: "equals",
      value: { kind: "enum", value: "approved" },
    },
  ],
};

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
  /** Email subject (email types only); null/omitted for page/portal types. */
  subject?: string;
  content: TemplateDocument;
  styleConfiguration: TemplateStyleConfiguration;
};

/**
 * Shared briefing-template name so the create step and the assignment lookup
 * (`seedBriefingAssignments`) never drift.
 */
export const BRIEFING_TEMPLATE_NAME = "Guest list confirmation";

/**
 * The seeded briefing page reproduces the approved external design
 * (`docs/designs/external/briefing/`). It is variable-driven: the attendee name
 * resolves through `{{ attendee.fullName }}` and the per-attendee data renders
 * through the `attendee_details` + `assigned_items` smart blocks. The copy is
 * Upclose-specific (the festival event is seeded as "Upclose 2026"). The design's
 * banner/map images and PDF download rows are intentionally omitted: those need
 * seeded `template_media` files + uploaded bytes (a separate follow-up); the
 * schema has no external-URL image/file block.
 */
const briefingPage: DemoTemplateDefinition = {
  type: "briefing_page",
  name: BRIEFING_TEMPLATE_NAME,
  description:
    "Guest-list confirmation briefing for Upclose 2026 attendees (seeded design demo).",
  content: doc(
    // System · required: event identity + the per-attendee general information.
    eventHeader(),
    dynamic("attendee_details", { showCustomFields: true }),
    dynamic("assigned_items", { groupBy: "date", showStatus: false }),
    // Editable sections.
    section(
      { showTitle: false },
      paragraph(
        text(
          "We would like to confirm your guest list request for Upclose 2026, taking place on Saturday 16th & Sunday 17th of May. Everything you need for the weekend is below.",
        ),
      ),
    ),
    section(
      { showTitle: true, title: "General information" },
      paragraph(
        text(
          "Upclose 2026 runs across two days at the Spaarnwoude event terrain. Doors open at 13:00 and the last entry is 22:00. Your guest list spot is valid for Sunday 17 May.",
        ),
      ),
      callout(
        "info",
        paragraph(bold("Collect your accreditation at the Guest Desk")),
        paragraph(
          text(
            "West entrance, open from 12:00. Bring this confirmation and photo ID.",
          ),
        ),
      ),
      button("button", {
        label: "Download ticket(s)",
        style: "primary",
        href: "https://runsheet.events",
      }),
    ),
    section(
      { showTitle: true, title: "Guest list information" },
      paragraph(
        text(
          "Your accreditation is personal and non-transferable. The name on the accreditation must match your ID. Re-entry is permitted with your wristband on the same day.",
        ),
      ),
    ),
    section(
      // Visibility example: shown only to approved attendees.
      { showTitle: true, title: "Travel & access", visibility: approvedOnly },
      paragraph(
        text(
          "The terrain is a 12-minute shuttle ride from Haarlem station. Shuttles run every 10 minutes from 12:00 until 02:00. We strongly recommend public transport — there is no public parking on site.",
        ),
      ),
    ),
    section(
      { showTitle: true, title: "Sustainability" },
      paragraph(
        text(
          "Upclose is a single-use-plastic-free event. We work with reusable cups, separated waste streams and a fully green-powered site. Please help us keep the terrain clean.",
        ),
      ),
      callout(
        "warning",
        paragraph(bold("Cup deposit is €1 per cup")),
        paragraph(
          text(
            "Return cups at any bar to get your deposit back, or keep them as a souvenir.",
          ),
        ),
      ),
      linkBlock(
        "https://runsheet.events",
        "Read our full sustainability charter",
      ),
    ),
    section(
      { showTitle: true, title: "Social safety" },
      paragraph(
        text(
          "Everyone deserves a safe and respectful weekend. Our Awareness Team is on site throughout the festival. If anything feels wrong — for you or someone else — reach out. No question is too small.",
        ),
      ),
    ),
  ),
  styleConfiguration: style({
    pageBackground: "#F2F2F1",
    contentBackground: "#FFFFFF",
    accentColor: "#4F46E5",
    textColor: "#1A1A1A",
    mutedTextColor: "#6B7280",
    borderColor: "#E7E5E4",
    contentWidth: 720,
    cardRadius: 16,
    paddingDensity: "comfortable",
    contentSpacing: "normal",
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
  subject: "You're confirmed for {{ event.name }}",
  content: doc(
    section(
      { showTitle: false },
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
    ),
    // Required hybrid action block (action URL is server-managed at send time).
    button("email_button", {
      label: "Confirm attendance",
      style: "primary",
      href: "https://app.example.com/briefing",
    }),
    dynamic("confirmation_details", {
      showEventDetails: true,
      showGuestlist: true,
    }),
    section(
      { showTitle: true, title: "What's next" },
      callout(
        "info",
        paragraph(
          text(
            "Keep this email handy — you'll need it, along with photo ID, at the accreditation desk.",
          ),
        ),
      ),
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
    ),
    dynamic("credential_summary", {
      variant: "compact",
      showCollectionPoint: true,
    }),
    section(
      { showTitle: false },
      paragraph(
        text("Questions? Just reply to this email or contact "),
        variable("event", "contactEmail"),
        text("."),
      ),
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
  subject: "Reminder: complete your partner order",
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
      subject: def.subject ?? null,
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
    name: BRIEFING_TEMPLATE_NAME,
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
