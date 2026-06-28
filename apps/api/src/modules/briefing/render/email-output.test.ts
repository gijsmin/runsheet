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
});
