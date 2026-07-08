import type {
  ResolvedBlockNode,
  ResolvedMark,
  ResolvedTextNode,
  TemplateRenderModel,
} from "@runsheet/template-renderer";
import { describe, expect, it } from "vitest";
import { renderAttendeeEmailHtml, renderAttendeeEmailText } from ".";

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

const fileDownloadBlock = (
  over: Partial<Extract<ResolvedBlockNode, { type: "file_download" }>> = {},
): ResolvedBlockNode => ({
  type: "file_download",
  url: "https://files.example.test/travel.pdf",
  label: null,
  name: "Travel & site map.pdf",
  mimeType: "application/pdf",
  sizeBytes: 1_234_567,
  ...over,
});

const attendeeDetails = (
  over: Partial<Extract<ResolvedBlockNode, { type: "attendee_details" }>> = {},
): ResolvedBlockNode => ({
  type: "attendee_details",
  heading: null,
  rows: [{ label: "Attendee", value: "Ada Lovelace" }],
  ...over,
});

const eventHeader = (
  over: Partial<Extract<ResolvedBlockNode, { type: "event_header" }>> = {},
): ResolvedBlockNode => ({
  type: "event_header",
  mode: "eventHeader",
  title: "Launch Night",
  date: "Friday 12 June",
  location: "Warehouse 8",
  bannerImage: null,
  backgroundColor: "#F7F7F8",
  textColor: "#1C1C1D",
  ...over,
});

describe("renderAttendeeEmailHtml", () => {
  it("renders a full document with heading, paragraph and an <a> action button", async () => {
    const html = await renderAttendeeEmailHtml(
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

  it("renders adjacent inline nodes contiguously (no React stream artifacts)", async () => {
    // "Hello " + resolved variable "Ada" — React's streaming renderer separates
    // adjacent text nodes with `<!-- -->`, which must be stripped from emails.
    const html = await renderAttendeeEmailHtml(
      model([para(txt("Hello "), txt("Ada"))]),
    );
    expect(html).toContain("Hello Ada");
    expect(html).not.toContain("<!-- -->");
    expect(html).not.toContain("<!--$-->");
  });

  it("HTML-escapes user-resolved text (no injection)", async () => {
    const html = await renderAttendeeEmailHtml(
      model([para(txt("<b>x</b> & y"))]),
    );
    expect(html).not.toContain("<b>x</b>");
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(html).toContain("&amp; y");
  });

  it("applies inline marks", async () => {
    const html = await renderAttendeeEmailHtml(
      model([para(txt("strong", [{ type: "bold" }]))]),
    );
    expect(html).toContain("<strong>strong</strong>");
  });

  it("uses the template accent color for the action button", async () => {
    const html = await renderAttendeeEmailHtml(
      model([emailButton("https://ext.example.com/b/KEY")]),
    );
    expect(html).toContain("#1E5C7E");
  });

  it("applies the button accent color, alignment and full width", async () => {
    const html = await renderAttendeeEmailHtml(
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

  it("renders an outline button with an accent border, not a fill", async () => {
    const html = await renderAttendeeEmailHtml(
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

  it("renders the attendee-details heading and row spacing", async () => {
    const html = await renderAttendeeEmailHtml(
      model([attendeeDetails({ heading: "General information" })]),
    );
    expect(html).toContain("General information");
    expect(html).toContain("padding:4px 12px 4px 0;");
  });

  it("preserves image alignment and pixel width in email HTML", async () => {
    const html = await renderAttendeeEmailHtml(
      model([
        imageBlock({ widthMode: "normal", width: 320, alignment: "right" }),
      ]),
    );
    expect(html).toContain('align="right"');
    expect(html).toContain("width:320px;");
    expect(html).toContain("max-width:100%;");
  });

  it("renders file-download links with file metadata in email HTML", async () => {
    const html = await renderAttendeeEmailHtml(model([fileDownloadBlock()]));
    expect(html).toContain('href="https://files.example.test/travel.pdf"');
    expect(html).toContain("Travel &amp; site map.pdf");
    expect(html).toContain("PDF · 1.2 MB");
  });

  it("renders a styled event header and banner image", async () => {
    const styled = await renderAttendeeEmailHtml(model([eventHeader()]));
    expect(styled).toContain("Launch Night");
    expect(styled).toContain("Friday 12 June");
    expect(styled).toContain("Warehouse 8");
    expect(styled).toContain("background:#F7F7F8");
    expect(styled).toContain("color:#1C1C1D");
    expect(styled).toContain("margin:-28px -28px 18px");
    expect(styled).not.toContain("border-radius:8px");

    const banner = await renderAttendeeEmailHtml(
      model([
        eventHeader({
          mode: "banner",
          bannerImage: {
            url: "https://files.example.test/header.jpg",
            alt: "Crowd at the entrance",
            objectFit: "cover",
            position: "center",
          },
        }),
      ]),
    );
    expect(banner).toContain('src="https://files.example.test/header.jpg"');
    expect(banner).toContain('alt="Crowd at the entrance"');
  });
});

describe("renderAttendeeEmailText", () => {
  it("includes text content and the button label + URL, without HTML tags", () => {
    const text = renderAttendeeEmailText(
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
    const text = renderAttendeeEmailText(
      model([attendeeDetails({ heading: "General information" })]),
    );
    expect(text).toContain("General information");
    expect(text).toContain("Attendee: Ada Lovelace");
  });

  it("includes event header text in the text fallback", () => {
    expect(renderAttendeeEmailText(model([eventHeader()]))).toBe(
      "Launch Night\nFriday 12 June\nWarehouse 8",
    );
  });

  it("uses the file name in file-download text fallback", () => {
    expect(renderAttendeeEmailText(model([fileDownloadBlock()]))).toBe(
      "Travel & site map.pdf: https://files.example.test/travel.pdf",
    );
  });
});
