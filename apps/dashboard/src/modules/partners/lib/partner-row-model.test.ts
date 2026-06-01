import { describe, expect, it } from "vitest";
import {
  formatContactName,
  getActiveContactCount,
  getPrimaryContact,
  getPrimaryContactSummary,
  getWebsiteHost,
  type PartnerContactInput,
  type PartnerInput,
  toPartnerListRow,
} from "@/modules/partners/lib/partner-row-model";

const contact = (
  overrides: Partial<PartnerContactInput> = {},
): PartnerContactInput => ({
  id: "c1",
  firstName: "Mara",
  lastName: "Lind",
  role: "Talent Lead",
  isPrimary: false,
  status: "ACTIVE",
  ...overrides,
});

const partner = (overrides: Partial<PartnerInput> = {}): PartnerInput => ({
  id: "p1",
  name: "Northstar Artist Agency",
  type: "AGENCY",
  status: "ACTIVE",
  website: "https://www.northstaragency.com/about",
  emailDomain: "northstaragency.com",
  updatedAt: "2026-05-28T10:00:00.000Z",
  contacts: [],
  ...overrides,
});

describe("formatContactName", () => {
  it("joins first and last name", () => {
    expect(formatContactName({ firstName: "Mara", lastName: "Lind" })).toBe(
      "Mara Lind",
    );
  });

  it("tolerates missing name parts", () => {
    expect(formatContactName({ firstName: "Mara", lastName: null })).toBe(
      "Mara",
    );
    expect(formatContactName({ firstName: null, lastName: null })).toBe("");
  });
});

describe("getWebsiteHost", () => {
  it("strips scheme, www, and path", () => {
    expect(getWebsiteHost("https://www.northstaragency.com/about")).toBe(
      "northstaragency.com",
    );
  });

  it("handles scheme-less input", () => {
    expect(getWebsiteHost("StageGrid.io/x?y=1")).toBe("stagegrid.io");
  });

  it("returns empty string for blank input", () => {
    expect(getWebsiteHost("")).toBe("");
    expect(getWebsiteHost(null)).toBe("");
    expect(getWebsiteHost(undefined)).toBe("");
  });
});

describe("getPrimaryContact", () => {
  it("returns the active primary contact name + role", () => {
    expect(
      getPrimaryContact([
        contact({ id: "c1", isPrimary: false }),
        contact({
          id: "c2",
          firstName: "Dev",
          lastName: "Okonkwo",
          role: "Crew Chief",
          isPrimary: true,
        }),
      ]),
    ).toEqual({ name: "Dev Okonkwo", role: "Crew Chief" });
  });

  it("ignores an archived primary contact", () => {
    expect(
      getPrimaryContact([contact({ isPrimary: true, status: "ARCHIVED" })]),
    ).toBeNull();
  });

  it("nulls a blank role", () => {
    expect(
      getPrimaryContact([contact({ isPrimary: true, role: "   " })]),
    ).toEqual({ name: "Mara Lind", role: null });
  });
});

describe("getPrimaryContactSummary", () => {
  it("uses email as the primary contact detail when present", () => {
    expect(
      getPrimaryContactSummary([
        contact({
          isPrimary: true,
          email: "mara@northstaragency.com",
          role: "Talent Lead",
        }),
      ]),
    ).toBe("Mara Lind · mara@northstaragency.com");
  });

  it("falls back to role when the primary contact has no email", () => {
    expect(
      getPrimaryContactSummary([
        contact({
          isPrimary: true,
          email: null,
          role: "Talent Lead",
        }),
      ]),
    ).toBe("Mara Lind · Talent Lead");
  });

  it("omits the separator when the primary contact has no detail", () => {
    expect(
      getPrimaryContactSummary([
        contact({
          isPrimary: true,
          email: null,
          role: null,
        }),
      ]),
    ).toBe("Mara Lind");
  });

  it("ignores archived primary contacts", () => {
    expect(
      getPrimaryContactSummary([
        contact({ isPrimary: true, status: "ARCHIVED" }),
      ]),
    ).toBeUndefined();
  });
});

describe("getActiveContactCount", () => {
  it("counts only active contacts", () => {
    expect(
      getActiveContactCount([
        contact({ id: "c1", status: "ACTIVE" }),
        contact({ id: "c2", status: "ARCHIVED" }),
        contact({ id: "c3", status: "ACTIVE" }),
      ]),
    ).toBe(2);
  });
});

describe("toPartnerListRow", () => {
  it("derives website host, contact count, and primary contact", () => {
    const row = toPartnerListRow(
      partner({
        contacts: [
          contact({ id: "c1", isPrimary: true }),
          contact({ id: "c2", status: "ARCHIVED" }),
        ],
      }),
    );
    expect(row.websiteHost).toBe("northstaragency.com");
    expect(row.website).toBe("https://www.northstaragency.com/about");
    expect(row.activeContactCount).toBe(1);
    expect(row.primaryContact).toEqual({
      name: "Mara Lind",
      role: "Talent Lead",
    });
  });

  it("nulls website fields when absent", () => {
    const row = toPartnerListRow(partner({ website: null }));
    expect(row.websiteHost).toBeNull();
    expect(row.website).toBeNull();
  });
});
