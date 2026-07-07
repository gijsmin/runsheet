import { describe, expect, it } from "vitest";
import {
  createPartnerContactInputSchema,
  createPartnerInputSchema,
  normalizePartnerEmailDomain,
  normalizePartnerPhone,
  normalizePartnerWebsite,
  partnerTypeValues,
  updatePartnerContactInputSchema,
  updatePartnerInputSchema,
} from "./partners";

describe("partner enums", () => {
  it("defines exactly the 10 partner types", () => {
    expect(partnerTypeValues).toEqual([
      "artist",
      "agency",
      "crew_company",
      "supplier",
      "sponsor",
      "press",
      "security",
      "hospitality",
      "volunteer_organization",
      "other",
    ]);
  });
});

describe("partner normalization helpers", () => {
  it("normalizePartnerWebsite trims, prefixes a scheme, and nulls empty", () => {
    expect(normalizePartnerWebsite("  example.com ")).toBe(
      "https://example.com",
    );
    expect(normalizePartnerWebsite("http://x.io")).toBe("http://x.io");
    expect(normalizePartnerWebsite("HTTPS://x.io")).toBe("HTTPS://x.io");
    expect(normalizePartnerWebsite("//example.com")).toBe(
      "https://example.com",
    );
    expect(normalizePartnerWebsite("   ")).toBeNull();
  });

  it("normalizePartnerEmailDomain lowercases, strips a leading @, and nulls empty", () => {
    expect(normalizePartnerEmailDomain("  Example.COM ")).toBe("example.com");
    expect(normalizePartnerEmailDomain("@Acme.io")).toBe("acme.io");
    expect(normalizePartnerEmailDomain(" @ ")).toBeNull();
    expect(normalizePartnerEmailDomain("")).toBeNull();
  });

  it("normalizePartnerPhone trims and nulls empty", () => {
    expect(normalizePartnerPhone("  +1 555 ")).toBe("+1 555");
    expect(normalizePartnerPhone("   ")).toBeNull();
  });
});

describe("createPartnerInputSchema", () => {
  it("trims the name and lowercases the GraphQL type", () => {
    expect(
      createPartnerInputSchema.parse({ name: "  Acme Co  ", type: "AGENCY" }),
    ).toMatchObject({ name: "Acme Co", type: "agency" });
  });

  it("normalizes optional fields and nulls empties", () => {
    expect(
      createPartnerInputSchema.parse({
        name: "Acme",
        type: "SUPPLIER",
        website: "acme.com",
        emailDomain: "@Acme.com",
        phone: "  ",
        notes: "   ",
      }),
    ).toMatchObject({
      website: "https://acme.com",
      emailDomain: "acme.com",
      phone: null,
      notes: null,
    });
  });

  it("rejects empty/too-long name and invalid type", () => {
    expect(() =>
      createPartnerInputSchema.parse({ name: "", type: "OTHER" }),
    ).toThrow();
    expect(() =>
      createPartnerInputSchema.parse({ name: "x".repeat(121), type: "OTHER" }),
    ).toThrow();
    expect(() =>
      createPartnerInputSchema.parse({ name: "ok", type: "PARTNER" }),
    ).toThrow();
  });

  it("rejects a website with no dotted host", () => {
    expect(() =>
      createPartnerInputSchema.parse({
        name: "Acme",
        type: "OTHER",
        website: "notaurl",
      }),
    ).toThrow();
  });
});

describe("updatePartnerInputSchema", () => {
  it("requires at least one field", () => {
    expect(() => updatePartnerInputSchema.parse({})).toThrow();
  });

  it("clears nullable fields with an explicit null", () => {
    expect(
      updatePartnerInputSchema.parse({ website: null, notes: null }),
    ).toEqual({ website: null, notes: null });
  });
});

describe("partner contact schemas", () => {
  it("requires firstName and validates email when present", () => {
    expect(
      createPartnerContactInputSchema.parse({
        firstName: " Jane ",
        email: "JANE@Acme.com",
        isPrimary: true,
      }),
    ).toMatchObject({
      firstName: "Jane",
      email: "jane@acme.com",
      isPrimary: true,
    });
    expect(() =>
      createPartnerContactInputSchema.parse({ firstName: "" }),
    ).toThrow();
    expect(() =>
      createPartnerContactInputSchema.parse({
        firstName: "Jo",
        email: "not-an-email",
      }),
    ).toThrow();
  });

  it("nulls empty optional contact fields", () => {
    expect(
      createPartnerContactInputSchema.parse({
        firstName: "Jo",
        lastName: "  ",
        email: "  ",
        phone: "",
      }),
    ).toMatchObject({ lastName: null, email: null, phone: null });
  });

  it("update requires at least one field", () => {
    expect(() => updatePartnerContactInputSchema.parse({})).toThrow();
  });
});
