import {
  type BlockNode,
  type BulletListNode,
  type ButtonNode,
  type CalloutNode,
  type CalloutTone,
  type ConditionalAttrs,
  DEFAULT_TEMPLATE_STYLE,
  type DividerNode,
  type DynamicBlockNode,
  EVENT_HEADER_DEFAULT_BACKGROUND,
  EVENT_HEADER_DEFAULT_TEXT,
  type FileDownloadNode,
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
const italic = (value: string): TextNode => ({
  type: "text",
  text: value,
  marks: [{ type: "italic" } satisfies Mark],
});
const linkText = (value: string, href: string): TextNode => ({
  type: "text",
  text: value,
  marks: [{ type: "link", attrs: { href } } satisfies Mark],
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
const orderedList = (...items: ListItemNode[]): BlockNode => ({
  type: "orderedList",
  content: items,
});
const bulletList = (...items: ListItemNode[]): BulletListNode => ({
  type: "bulletList",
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
  attrs: ButtonNode["attrs"],
): ButtonNode => ({ type: kind, attrs });
const fileDownload = (fileId: string, label: string): FileDownloadNode => ({
  type: "file_download",
  attrs: { fileId, label },
});
const dynamic = (
  kind: DynamicBlockNode["type"],
  attrs: Record<string, unknown>,
): DynamicBlockNode => ({ type: kind, attrs });
const mapLink = (href: string, label: string): BlockNode => ({
  type: "map_link",
  attrs: { href, label },
});
const eventHeader = (): DynamicBlockNode => ({
  type: "event_header",
  attrs: {
    mode: "eventHeader",
    bannerImage: null,
    backgroundColor: EVENT_HEADER_DEFAULT_BACKGROUND,
    textColor: EVENT_HEADER_DEFAULT_TEXT,
    showLocation: true,
    showDateRange: true,
  },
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

/** Builds a style configuration from the neutral default plus a few overrides. */
const style = (
  overrides: Partial<TemplateStyleConfiguration>,
): TemplateStyleConfiguration => ({ ...DEFAULT_TEMPLATE_STYLE, ...overrides });

// ---------------------------------------------------------------------------
// Template definitions — one realistic example per template type. Each passes
// `validateAgainstTemplateDefinition(content, type)` (covered by `templates.test.ts`).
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
const BRIEFING_TEMPLATE_NAME = "Guest list confirmation";
const BRIEFING_PDF_FILE_ID = "6f98340d-0f9f-45b5-b2bb-f19f70ef1a39";
const BRIEFING_PDF_STORAGE_KEY = "seed/upclose-2026/travel-site-map.pdf";
const BRIEFING_PDF_NAME = "Travel & site map.pdf";
const BRIEFING_PDF_SIZE_BYTES = 1_200_000;

/**
 * The seeded briefing page reproduces the approved external design
 * (`docs/designs/external/briefing/`). It is variable-driven: the attendee name
 * resolves through `{{ attendee.fullName }}` and the per-attendee data renders
 * through the `attendee_details` smart block. The copy is Upclose-specific (the
 * festival event is seeded as "Upclose 2026"). Map/PDF examples use safe link
 * nodes and are rendered by the external app as design placeholders.
 */
const briefingPage: DemoTemplateDefinition = {
  type: "briefing_page",
  name: BRIEFING_TEMPLATE_NAME,
  description:
    "Guest-list confirmation briefing for Upclose 2026 attendees (seeded design demo).",
  content: doc(
    // System · required: event identity artwork placeholder.
    eventHeader(),
    heading(
      2,
      text("Guest list confirmation "),
      variable("attendee", "fullName"),
    ),
    paragraph(
      text("We would like to confirm your guest list request for "),
      bold("Upclose 2026"),
      text(
        ", taking place on Saturday 16th & Sunday 17th of May. Everything you need for the weekend is below — please ",
      ),
      linkText("check your details", "#details"),
      text(" and bring this confirmation with you."),
    ),
    divider(),
    dynamic("attendee_details", {
      heading: "Attendee details",
      density: "comfortable",
      fields: [
        {
          id: "attendee",
          label: "Attendee",
          source: { type: "variable", scope: "attendee", key: "fullName" },
          visible: true,
        },
        {
          id: "email",
          label: "Email",
          source: { type: "variable", scope: "attendee", key: "email" },
          visible: true,
        },
        {
          id: "company",
          label: "Company",
          source: { type: "customField", key: "company" },
          visible: true,
        },
        {
          id: "role",
          label: "Role",
          source: { type: "customField", key: "role" },
          visible: true,
        },
        {
          id: "dietary",
          label: "Dietary preference",
          source: { type: "customField", key: "dietary" },
          visible: true,
        },
        {
          id: "assigned-items",
          label: "Assigned items",
          source: { type: "variable", scope: "assignedItems", key: "list" },
          visible: true,
        },
      ],
    }),
    callout(
      "info",
      heading(3, text("Collect your accreditation at the Guest Desk")),
      paragraph(
        text(
          "West entrance, open from 12:00. Bring this confirmation and a photo ID.",
        ),
      ),
    ),
    button("button", {
      label: "Download ticket(s)",
      style: "primary",
      href: "https://runsheet.events/tickets",
      variant: "solid",
      alignment: "left",
      widthMode: "auto",
      accentColor: "#5B5BD6",
    }),
    button("button", {
      label: "Add to calendar",
      style: "secondary",
      href: "https://runsheet.events/calendar",
      variant: "outline",
      alignment: "left",
      widthMode: "auto",
      accentColor: "#E7E5E2",
    }),
    divider(),
    heading(3, text("General information")),
    paragraph(
      text(
        "Upclose 2026 runs across two days at the Spaarnwoude event terrain. ",
      ),
      bold("Doors open at 13:00"),
      text(
        " and last entry is 22:00. A few things worth knowing before you arrive:",
      ),
    ),
    bulletList(
      listItem(
        paragraph(
          text("Your accreditation is "),
          italic("personal and non-transferable"),
          text(" — the name must match your ID."),
        ),
      ),
      listItem(
        paragraph(
          text("Re-entry is permitted with your wristband on the same day."),
        ),
      ),
      listItem(
        paragraph(
          text("There is no public parking on site; see travel info below."),
        ),
      ),
    ),
    paragraph(
      linkText(
        "Read the full event guide",
        "https://runsheet.events/event-guide",
      ),
    ),
    heading(3, text("Getting there")),
    paragraph(
      text(
        "The terrain is a 12-minute shuttle ride from Haarlem station. Shuttles run every 10 minutes from 12:00 until 02:00. We strongly recommend public transport.",
      ),
    ),
    mapLink(
      "https://maps.example.invalid/upclose",
      "SITE & TRAVEL MAP - 1280 x 720",
    ),
    paragraph(
      text(
        "Shuttle drop-off is at the West entrance, a 3-minute walk from the Guest Desk.",
      ),
    ),
    paragraph(
      text(
        "Cycling? There is guarded bike parking at the North gate, free for guest list attendees.",
      ),
    ),
    fileDownload(BRIEFING_PDF_FILE_ID, BRIEFING_PDF_NAME),
    heading(3, text("Sustainability")),
    paragraph(
      text(
        "Upclose is a single-use-plastic-free event. We work with reusable cups, separated waste streams and a fully green-powered site. Please help us keep the terrain clean.",
      ),
    ),
    callout(
      "warning",
      heading(3, text("Cup deposit is €1 per cup")),
      paragraph(
        text(
          "Return cups at any bar to get your deposit back, or keep them as a souvenir.",
        ),
      ),
    ),
    paragraph(
      text(
        "Everyone deserves a safe and respectful weekend. Our Awareness Team is on site throughout the festival. If anything feels wrong — for you or someone else — reach out. No question is too small.",
      ),
    ),
  ),
  styleConfiguration: style({
    pageBackground: "#EFECE6",
    contentBackground: "#FFFFFF",
    accentColor: "#5B5BD6",
    textColor: "#18181B",
    mutedTextColor: "#78716C",
    borderColor: "#E7E5E2",
    contentWidth: 780,
    cardRadius: 16,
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
      { showTitle: false, title: "Intro" },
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
      variant: "solid",
      alignment: "center",
      widthMode: "auto",
      accentColor: "#16A34A",
    }),
    section(
      { showTitle: false, title: "Footer & instructions" },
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
  await seedBriefingPdfFile(repos, args);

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

const seedBriefingPdfFile = async (
  repos: Repositories,
  args: { workspaceId: string; eventId: string; createdBy: string },
): Promise<void> => {
  if (await repos.files.findById(BRIEFING_PDF_FILE_ID)) return;

  const pending = await repos.files.insertPending({
    id: BRIEFING_PDF_FILE_ID,
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    userId: null,
    kind: "template_media",
    storageProvider: "s3",
    bucket: "seed-template-media",
    storageKey: BRIEFING_PDF_STORAGE_KEY,
    name: BRIEFING_PDF_NAME,
    mimeType: "application/pdf",
    sizeBytes: BRIEFING_PDF_SIZE_BYTES,
    uploadedBy: args.createdBy,
    uploadExpiresAt: new Date(Date.now() + 60_000),
  });
  const uploaded = await repos.files.markUploaded(pending.id, {
    mimeType: "application/pdf",
    sizeBytes: BRIEFING_PDF_SIZE_BYTES,
  });
  if (!uploaded) throw new Error("seed briefing PDF upload failed");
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
