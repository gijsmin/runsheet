import { describe, expect, it } from "vitest";
import {
  isSafeHref,
  TEMPLATE_DOCUMENT_VERSION,
  templateDocumentSchema,
} from "./templates";

describe("isSafeHref", () => {
  it("allows http(s), mailto, tel, and relative app links", () => {
    for (const href of [
      "https://example.com",
      "http://foo.test/path?q=1",
      "mailto:hi@example.com",
      "tel:+15551234",
      "/attendee/123",
      "#section",
    ]) {
      expect(isSafeHref(href)).toBe(true);
    }
  });

  it("rejects dangerous schemes and empty input", () => {
    for (const href of [
      "javascript:alert(1)",
      "data:text/html,<script>",
      "vbscript:msgbox",
      "  ",
      "",
    ]) {
      expect(isSafeHref(href)).toBe(false);
    }
  });
});

describe("template document href validation (server-side, not editor-only)", () => {
  const docWithLinkMark = (href: string) => ({
    type: "doc",
    version: TEMPLATE_DOCUMENT_VERSION,
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "x",
            marks: [{ type: "link", attrs: { href } }],
          },
        ],
      },
    ],
  });
  const docWithLinkBlock = (href: string) => ({
    type: "doc",
    version: TEMPLATE_DOCUMENT_VERSION,
    content: [{ type: "link_block", attrs: { href } }],
  });

  it("accepts safe hrefs on link marks and link blocks", () => {
    expect(
      templateDocumentSchema.safeParse(docWithLinkMark("https://ok.test"))
        .success,
    ).toBe(true);
    expect(
      templateDocumentSchema.safeParse(docWithLinkBlock("/portal")).success,
    ).toBe(true);
  });

  it("rejects dangerous-scheme hrefs in stored content", () => {
    expect(
      templateDocumentSchema.safeParse(docWithLinkMark("javascript:alert(1)"))
        .success,
    ).toBe(false);
    expect(
      templateDocumentSchema.safeParse(docWithLinkBlock("data:text/html,x"))
        .success,
    ).toBe(false);
  });
});
