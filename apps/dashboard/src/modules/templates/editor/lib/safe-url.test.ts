import { describe, expect, it } from "vitest";
import { normalizeLinkHref } from "./safe-url";

// `isSafeHref` itself is covered in @runsheet/validation; here we only exercise
// the editor-local bare-domain upgrade convenience.
describe("normalizeLinkHref", () => {
  it("upgrades a bare domain to https and passes through safe urls", () => {
    expect(normalizeLinkHref("example.com")).toBe("https://example.com");
    expect(normalizeLinkHref("www.foo.com/x")).toBe("https://www.foo.com/x");
    expect(normalizeLinkHref("https://ok.test")).toBe("https://ok.test");
    expect(normalizeLinkHref("mailto:a@b.co")).toBe("mailto:a@b.co");
    expect(normalizeLinkHref("tel:+15551234567")).toBe("tel:+15551234567");
  });

  it("returns null for unsafe or empty targets", () => {
    expect(normalizeLinkHref("javascript:alert(1)")).toBeNull();
    expect(normalizeLinkHref("data:text/html,<script>")).toBeNull();
    expect(normalizeLinkHref("not a url")).toBeNull();
    expect(normalizeLinkHref("")).toBeNull();
  });
});
