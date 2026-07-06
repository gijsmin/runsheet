import {
  DEFAULT_TEMPLATE_STYLE,
  parseTemplateDocument,
} from "@runsheet/validation";
import { describe, expect, it, vi } from "vitest";
import type { TemplateRenderModel } from "./model";
import type { RenderAttendeePreviewDeps } from "./preview";

vi.mock("./preview", () => ({ renderAttendeeTemplate: vi.fn() }));

import { renderAttendeeTemplate } from "./preview";
import { renderAttendeeEmailTemplate } from "./render-email";

const mocked = vi.mocked(renderAttendeeTemplate);

const STYLE: TemplateRenderModel["style"] = {
  pageBackground: "#F4F3EF",
  contentBackground: "#FFFFFF",
  accentColor: "#1E5C7E",
  textColor: "#1F2933",
  mutedTextColor: "#6B7280",
  borderColor: "#E5E7EB",
  contentWidth: 720,
  cardRadius: 12,
  blockSpacing: "regular",
};

const modelWith = (href: string | null): TemplateRenderModel => ({
  type: "doc",
  style: STYLE,
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Hello Ada" }] },
    {
      type: "callout",
      tone: "warning",
      content: [
        {
          type: "heading",
          level: 3,
          content: [{ type: "text", text: "Cup deposit is €1 per cup" }],
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Return cups at any bar to get your deposit back.",
            },
          ],
        },
      ],
    },
    {
      type: "email_button",
      label: "Confirm attendance",
      style: "primary",
      href,
      variant: null,
      alignment: null,
      widthMode: null,
      accentColor: null,
    },
  ],
});

const deps = {} as unknown as RenderAttendeePreviewDeps;
const args = (actionUrls: { email_button?: string }) => ({
  template: {
    type: "attendee_email" as const,
    content: parseTemplateDocument({ type: "doc", version: 1, content: [] }),
    subject: "Hi {{ attendee.firstName }}",
    styleConfiguration: DEFAULT_TEMPLATE_STYLE,
  },
  attendee: {} as never,
  actionUrls,
});

describe("renderAttendeeEmailTemplate", () => {
  it("returns ok with subject, html and text when the action URL is injected", async () => {
    mocked.mockResolvedValue({
      status: "ok",
      model: modelWith("https://ext.example.com/b/KEY"),
      subject: "Hi Ada",
    });
    const result = await renderAttendeeEmailTemplate(
      deps,
      args({ email_button: "https://ext.example.com/b/KEY" }),
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.subject).toBe("Hi Ada");
      expect(result.html).toContain("Hello Ada");
      expect(result.html).toContain("Cup deposit is €1 per cup");
      expect(result.html).toContain("#FBF1DD");
      expect(result.html).toContain('href="https://ext.example.com/b/KEY"');
      expect(result.text).toContain(
        "Confirm attendance: https://ext.example.com/b/KEY",
      );
    }
  });

  it("fails with missing_action_url when the action button has no resolved target", async () => {
    mocked.mockResolvedValue({
      status: "ok",
      model: modelWith(null),
      subject: "Hi Ada",
    });
    const result = await renderAttendeeEmailTemplate(deps, args({}));
    expect(result.status).toBe("missing_action_url");
  });

  it("passes through a missing_subject failure", async () => {
    mocked.mockResolvedValue({ status: "missing_subject", message: "x" });
    const result = await renderAttendeeEmailTemplate(
      deps,
      args({ email_button: "https://ext.example.com/b/KEY" }),
    );
    expect(result.status).toBe("missing_subject");
  });

  it("maps an unavailable render to unavailable", async () => {
    mocked.mockResolvedValue({ status: "unavailable" });
    const result = await renderAttendeeEmailTemplate(
      deps,
      args({ email_button: "https://ext.example.com/b/KEY" }),
    );
    expect(result.status).toBe("unavailable");
  });
});
