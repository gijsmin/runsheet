import { describe, expect, it } from "vitest";
import { TEMPLATE_DOCUMENT_VERSION, templateDocumentSchema } from "./document";

// A real v4 UUID (version nibble 4, variant nibble 8) so the only thing the
// negative cases vary is the offending attr, not a malformed id.
const VALID_UUID = "4d3c2b1a-0f9e-4d8c-8b6a-5e4d3c2b1a09";

const doc = (node: unknown) => ({
  type: "doc",
  version: TEMPLATE_DOCUMENT_VERSION,
  content: [node],
});

const accepts = (node: unknown): boolean =>
  templateDocumentSchema.safeParse(doc(node)).success;

// Media elements may only reference an uploaded file by UUID `fileId`; the
// renderer derives the URL from our config + the stored key, so content can
// never carry an attacker-controlled URL. These guards lock that at the schema
// boundary — the strict, fileId-only shape is a security invariant, not a style
// preference.
describe("template media URL-injection guards", () => {
  it("accepts an image that references an uploaded file by UUID", () => {
    expect(
      accepts({ type: "image", attrs: { fileId: VALID_UUID, alt: "x" } }),
    ).toBe(true);
  });

  it("rejects an image whose fileId is a custom URL rather than a UUID", () => {
    expect(
      accepts({
        type: "image",
        attrs: { fileId: "https://evil.example/x.png" },
      }),
    ).toBe(false);
  });

  it("rejects an image carrying a raw src/url (strict, fileId-only)", () => {
    expect(
      accepts({
        type: "image",
        attrs: { fileId: VALID_UUID, src: "https://evil.example/x.png" },
      }),
    ).toBe(false);
    expect(
      accepts({
        type: "image",
        attrs: { fileId: VALID_UUID, url: "https://evil.example/x.png" },
      }),
    ).toBe(false);
    expect(
      accepts({ type: "image", attrs: { src: "https://evil.example/x.png" } }),
    ).toBe(false);
  });

  it("rejects a file_download carrying a raw url/href (strict, fileId-only)", () => {
    expect(
      accepts({
        type: "file_download",
        attrs: { fileId: VALID_UUID, url: "https://evil.example/x.pdf" },
      }),
    ).toBe(false);
    expect(
      accepts({
        type: "file_download",
        attrs: { fileId: VALID_UUID, href: "https://evil.example/x.pdf" },
      }),
    ).toBe(false);
  });
});
