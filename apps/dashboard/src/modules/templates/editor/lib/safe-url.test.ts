import { describe, expect, it } from "vitest";
import { isSafeUrl, normalizeLinkHref } from "./safe-url";

describe("isSafeUrl", () => {
  it("allows http(s), mailto, tel, and relative app links", () => {
    for (const url of [
      "https://example.com",
      "http://foo.test/path?q=1",
      "mailto:hi@example.com",
      "tel:+15551234",
      "/attendee/123",
      "#section",
    ]) {
      expect(isSafeUrl(url)).toBe(true);
    }
  });

  it("rejects dangerous schemes and empty input", () => {
    for (const url of [
      "javascript:alert(1)",
      "data:text/html,<script>",
      "vbscript:msgbox",
      "  ",
      "",
    ]) {
      expect(isSafeUrl(url)).toBe(false);
    }
  });
});

describe("normalizeLinkHref", () => {
  it("upgrades a bare domain to https and passes through safe urls", () => {
    expect(normalizeLinkHref("example.com")).toBe("https://example.com");
    expect(normalizeLinkHref("www.foo.com/x")).toBe("https://www.foo.com/x");
    expect(normalizeLinkHref("https://ok.test")).toBe("https://ok.test");
    expect(normalizeLinkHref("mailto:a@b.co")).toBe("mailto:a@b.co");
  });

  it("returns null for unsafe or empty targets", () => {
    expect(normalizeLinkHref("javascript:alert(1)")).toBeNull();
    expect(normalizeLinkHref("not a url")).toBeNull();
    expect(normalizeLinkHref("")).toBeNull();
  });
});
