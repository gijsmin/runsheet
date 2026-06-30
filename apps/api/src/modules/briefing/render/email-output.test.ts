import { describe, expect, it } from "vitest";
import { renderEmailHtml, renderEmailText } from "./email-output";
import type {
  ResolvedBlockNode,
  ResolvedMark,
  ResolvedTextNode,
  TemplateRenderModel,
} from "./model";

const STYLE: TemplateRenderModel["style"] = {
  pageBackground: "#F4F3EF",
  contentBackground: "#FFFFFF",
  accentColor: "#1E5C7E",
  textColor: "#1F2933",
  mutedTextColor: "#6B7280",
  borderColor: "#E5E7EB",
  contentWidth: 720,
  cardRadius: 12,
};

const model = (content: ResolvedBlockNode[]): TemplateRenderModel => ({
  type: "doc",
  style: STYLE,
  content,
});

const txt = (text: string, marks?: ResolvedMark[]): ResolvedTextNode =>
  marks ? { type: "text", text, marks } : { type: "text", text };

const para = (...nodes: ResolvedTextNode[]): ResolvedBlockNode => ({
  type: "paragraph",
  content: nodes,
});

const heading = (text: string): ResolvedBlockNode => ({
  type: "heading",
  level: 2,
  content: [txt(text)],
});

const emailButton = (href: string | null): ResolvedBlockNode => ({
  type: "email_button",
  label: "Confirm attendance",
  style: "primary",
  href,
  variant: null,
  alignment: null,
  widthMode: null,
  accentColor: null,
});

const imageBlock = (
  over: Partial<Extract<ResolvedBlockNode, { type: "image" }>> = {},
): ResolvedBlockNode => ({
  type: "image",
  url: "https://files.example.test/map.jpg",
  alt: null,
  width: null,
  widthMode: null,
  alignment: null,
  ...over,
});

const attendeeDetails = (
  over: Partial<Extract<ResolvedBlockNode, { type: "attendee_details" }>> = {},
): ResolvedBlockNode => ({
  type: "attendee_details",
  heading: null,
  density: "comfortable",
  rows: [{ label: "Attendee", value: "Ada Lovelace" }],
  ...over,
});

describe("renderEmailHtml", () => {
  it("renders a full document with heading, paragraph and an <a> action button", () => {
    const html = renderEmailHtml(
      model([
        heading("Welcome"),
        para(txt("Hi Ada")),
        emailButton("https://ext.example.com/b/KEY"),
      ]),
    );
    expect(html.toLowerCase()).toContain("<!doctype html");
    expect(html).toContain("Welcome");
    expect(html).toContain("Hi Ada");
    expect(html).toContain('href="https://ext.example.com/b/KEY"');
    expect(html).toContain("Confirm attendance");
  });

  it("HTML-escapes user-resolved text (no injection)", () => {
    const html = renderEmailHtml(model([para(txt("<b>x</b> & y"))]));
    expect(html).not.toContain("<b>x</b>");
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(html).toContain("&amp; y");
  });

  it("applies inline marks", () => {
    const html = renderEmailHtml(
      model([para(txt("strong", [{ type: "bold" }]))]),
    );
    expect(html).toContain("<strong>strong</strong>");
  });

  it("uses the template accent color for the action button", () => {
    const html = renderEmailHtml(
      model([emailButton("https://ext.example.com/b/KEY")]),
    );
    expect(html).toContain("#1E5C7E");
  });

  it("applies the button accent color, alignment and full width", () => {
    const html = renderEmailHtml(
      model([
        {
          type: "email_button",
          label: "Confirm",
          style: "primary",
          href: "https://ext.example.com/b/KEY",
          variant: "solid",
          alignment: "center",
          widthMode: "full",
          accentColor: "#16A34A",
        },
      ]),
    );
    expect(html).toContain("#16A34A");
    expect(html).toContain('align="center"');
    expect(html).toContain("width:100%;");
  });

  it("renders an outline button with an accent border, not a fill", () => {
    const html = renderEmailHtml(
      model([
        {
          type: "email_button",
          label: "Confirm",
          style: "primary",
          href: "https://ext.example.com/b/KEY",
          variant: "outline",
          alignment: null,
          widthMode: null,
          accentColor: "#16A34A",
        },
      ]),
    );
    expect(html).toContain("border:1px solid #16A34A");
    expect(html).toContain("color:#16A34A");
  });

  it("renders the attendee-details heading and tightens rows when compact", () => {
    const comfortable = renderEmailHtml(
      model([attendeeDetails({ heading: "General information" })]),
    );
    expect(comfortable).toContain("General information");
    expect(comfortable).toContain("padding:4px 12px 4px 0;");

    const compact = renderEmailHtml(
      model([attendeeDetails({ density: "compact" })]),
    );
    expect(compact).toContain("padding:1px 12px 1px 0;");
  });

  it("preserves image alignment and pixel width in email HTML", () => {
    const html = renderEmailHtml(
      model([
        imageBlock({ widthMode: "normal", width: 320, alignment: "right" }),
      ]),
    );
    expect(html).toContain('align="right"');
    expect(html).toContain("width:320px;");
    expect(html).toContain("max-width:100%;");
  });
});

describe("renderEmailText", () => {
  it("includes text content and the button label + URL, without HTML tags", () => {
    const text = renderEmailText(
      model([
        heading("Welcome"),
        para(txt("Hi Ada")),
        emailButton("https://ext.example.com/b/KEY"),
      ]),
    );
    expect(text).toContain("Welcome");
    expect(text).toContain("Hi Ada");
    expect(text).toContain("Confirm attendance: https://ext.example.com/b/KEY");
    expect(text).not.toMatch(/<\/?[a-z]/i);
  });

  it("prepends the attendee-details heading in the text fallback", () => {
    const text = renderEmailText(
      model([attendeeDetails({ heading: "General information" })]),
    );
    expect(text).toContain("General information");
    expect(text).toContain("Attendee: Ada Lovelace");
  });
});
