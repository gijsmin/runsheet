import type { Repositories } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import type { StorageProvider } from "@/core/storage/storage.types";
import type { BriefingData } from "./briefing-data";
import type { BuildModelDeps } from "./build-model";
import { type HybridActionUrls, renderTemplate } from "./render-template";

const data = (): BriefingData => ({
  attendee: {
    name: "Ada Lovelace",
    email: "ada@example.com",
    status: "approved",
    source: "internal",
  } as unknown as BriefingData["attendee"],
  guestlist: {
    id: "gl-1",
    name: "Crew",
  } as unknown as BriefingData["guestlist"],
  event: {
    name: "Launch Night",
    location: "Warehouse 8",
    timezone: "Europe/Amsterdam",
  } as unknown as BriefingData["event"],
  customFieldValues: new Map(),
  customFields: [],
  assignedItems: [],
  eventDates: [
    {
      id: "date-1",
      startsAt: new Date("2026-06-12T16:00:00.000Z"),
      endsAt: new Date("2026-06-12T21:30:00.000Z"),
      isShowDay: true,
    },
  ],
});

const deps = (): BuildModelDeps => ({
  repos: {
    files: { findById: vi.fn(async () => null) },
  } as unknown as Pick<Repositories, "files">,
  storage: {
    publicBaseUrl: "https://files.test",
    getPublicUrl: vi.fn((key: string) => `https://files.test/${key}`),
  } as unknown as StorageProvider,
  data: data(),
  eventId: "ev-1",
  style: {
    pageBackground: "#F4F3EF",
    contentBackground: "#FFFFFF",
    accentColor: "#1E5C7E",
    textColor: "#1F2933",
    mutedTextColor: "#6B7280",
    borderColor: "#E5E7EB",
    contentWidth: 720,
    cardRadius: 12,
  },
});

const attendeeDetails = {
  type: "attendee_details",
  attrs: {},
};
const eventHeader = { type: "event_header", attrs: { showVenue: true } };
const para = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const doc = (content: unknown[]) => ({ type: "doc", version: 1, content });

const render = (document: unknown) =>
  renderTemplate({
    document,
    type: "briefing_page",
    context: { kind: "attendee", deps: deps() },
  });

const emailButton = (href?: string) => ({
  type: "email_button",
  attrs: {
    label: "Confirm attendance",
    style: "primary",
    ...(href ? { href } : {}),
  },
});

const renderEmail = (
  document: unknown,
  subject?: string,
  actionUrls?: HybridActionUrls,
) =>
  renderTemplate({
    document,
    type: "attendee_email",
    subject,
    actionUrls,
    context: { kind: "attendee", deps: deps() },
  });

describe("renderTemplate (briefing_page, attendee context)", () => {
  it("renders a valid briefing document to the template render model", async () => {
    const result = await render(
      doc([
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            { type: "text", text: "Hi " },
            {
              type: "variable",
              attrs: { scope: "attendee", key: "firstName" },
            },
          ],
        },
        eventHeader,
        attendeeDetails,
        para("Welcome"),
      ]),
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.model.type).toBe("doc");
      expect(result.model.style.contentWidth).toBe(720);
      // The variable resolved into the heading text.
      expect(JSON.stringify(result.model)).toContain("Ada");
    }
  });

  it("rejects a briefing document missing its required general-information block", async () => {
    const result = await render(doc([para("No general info")]));
    expect(result.status).toBe("missing_required_block");
  });

  it("rejects content with a block not allowed for the type", async () => {
    // order_summary is an order-only block.
    const result = await render(
      doc([attendeeDetails, { type: "order_summary", attrs: {} }]),
    );
    expect(result.status).toBe("invalid_content");
  });

  it("evaluates visibility rules — hidden branches are omitted", async () => {
    const branch = (status: string, text: string) => ({
      type: "conditional_content",
      attrs: {
        version: 1,
        logic: "all",
        conditions: [
          {
            source: "attendee",
            field: "status",
            operator: "equals",
            value: { kind: "enum", value: status },
          },
        ],
      },
      content: [para(text)],
    });
    const result = await render(
      doc([
        eventHeader,
        attendeeDetails,
        branch("approved", "SHOWN"),
        branch("declined", "HIDDEN"),
      ]),
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const serialized = JSON.stringify(result.model);
      expect(serialized).toContain("SHOWN");
      expect(serialized).not.toContain("HIDDEN");
    }
  });

  it("renders an event_header to the event identity block", async () => {
    const result = await render(doc([eventHeader, attendeeDetails]));
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const header = result.model.content.find(
        (block) => block.type === "event_header",
      );
      expect(header).toMatchObject({
        title: "Launch Night",
        date: "18:00 - 23:30",
        venue: "Warehouse 8",
      });
    }
  });

  it("renders a section title only when showTitle is true and omits hidden sections", async () => {
    const section = (
      attrs: Record<string, unknown>,
      text: string,
    ): unknown => ({ type: "section", attrs, content: [para(text)] });
    const result = await render(
      doc([
        eventHeader,
        attendeeDetails,
        section({ showTitle: true, title: "Visible Title" }, "BODY_A"),
        section({ showTitle: false, title: "Hidden Title" }, "BODY_B"),
        section(
          {
            showTitle: false,
            visibility: {
              version: 1,
              mode: "show",
              logic: "all",
              conditions: [
                {
                  source: "attendee",
                  field: "status",
                  operator: "equals",
                  value: { kind: "enum", value: "declined" },
                },
              ],
            },
          },
          "SECTION_HIDDEN",
        ),
      ]),
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const serialized = JSON.stringify(result.model);
      expect(serialized).toContain("Visible Title");
      expect(serialized).toContain("BODY_A");
      expect(serialized).toContain("BODY_B");
      expect(serialized).not.toContain("Hidden Title"); // showTitle:false
      expect(serialized).not.toContain("SECTION_HIDDEN"); // rule fails → omitted
    }
  });

  it("hides a section whose hide-mode rule matches", async () => {
    const section = (mode: string, text: string): unknown => ({
      type: "section",
      attrs: {
        showTitle: false,
        visibility: {
          version: 1,
          mode,
          logic: "all",
          conditions: [
            {
              source: "attendee",
              field: "status",
              operator: "equals",
              value: { kind: "enum", value: "approved" },
            },
          ],
        },
      },
      content: [para(text)],
    });
    // The test attendee is "approved": a hide-when-approved section is removed;
    // a hide-when-declined section is shown.
    const result = await render(
      doc([
        eventHeader,
        attendeeDetails,
        section("hide", "HIDE_FROM_APPROVED"),
      ]),
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(JSON.stringify(result.model)).not.toContain("HIDE_FROM_APPROVED");
    }
  });
});

describe("renderTemplate (attendee_email, attendee context)", () => {
  it("renders a valid attendee email with a resolved subject", async () => {
    const result = await renderEmail(
      doc([para("Hello"), emailButton()]),
      "Welcome {{ attendee.firstName }}",
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.subject).toBe("Welcome Ada");
      expect(JSON.stringify(result.model)).toContain("Confirm attendance");
    }
  });

  it("resolves subject variables consistently with the body (unknown → empty)", async () => {
    const result = await renderEmail(
      doc([para("Hi"), emailButton()]),
      "{{ attendee.fullName }} · {{ order.total }}",
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.subject).toBe("Ada Lovelace · ");
    }
  });

  it("neutralizes the email action button href when no server URL is supplied (preview)", async () => {
    const result = await renderEmail(
      doc([para("Hi"), emailButton("https://author.example.com/confirm")]),
      "Subject",
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const button = result.model.content.find(
        (block) => block.type === "email_button",
      );
      expect(button?.type).toBe("email_button");
      if (button?.type === "email_button") {
        expect(button.href).toBeNull();
      }
    }
  });

  it("injects the server-managed action URL, ignoring the author href", async () => {
    const result = await renderEmail(
      doc([para("Hi"), emailButton("https://author.example.com/ignored")]),
      "Subject",
      { email_button: "https://ext.example.com/b/KEY123" },
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const button = result.model.content.find(
        (block) => block.type === "email_button",
      );
      if (button?.type === "email_button") {
        expect(button.href).toBe("https://ext.example.com/b/KEY123");
      }
    }
  });

  it("rejects an unsafe injected action URL (href stays null)", async () => {
    const result = await renderEmail(
      doc([para("Hi"), emailButton()]),
      "Subject",
      { email_button: "javascript:alert(1)" },
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const button = result.model.content.find(
        (block) => block.type === "email_button",
      );
      if (button?.type === "email_button") {
        expect(button.href).toBeNull();
      }
    }
  });

  it("returns missing_subject when an email template has no usable subject", async () => {
    const blank = await renderEmail(doc([para("Hi"), emailButton()]), "   ");
    expect(blank.status).toBe("missing_subject");
    const absent = await renderEmail(doc([para("Hi"), emailButton()]));
    expect(absent.status).toBe("missing_subject");
  });

  it("returns missing_required_block when the email action button is absent", async () => {
    const result = await renderEmail(doc([para("No button here")]), "Subject");
    expect(result.status).toBe("missing_required_block");
  });
});
