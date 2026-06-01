import { describe, expect, it } from "vitest";
import {
  contactDraftFromRecord,
  contactDraftToMutationInput,
  partnerDraftFromRecord,
  partnerDraftToMutationInput,
} from "@/modules/partners/lib/partner-form";

describe("partner form helpers", () => {
  it("trims partner draft values and omits empty optional fields", () => {
    expect(
      partnerDraftToMutationInput({
        name: "  Northstar  ",
        type: "AGENCY",
        website: "  ",
        emailDomain: " northstaragency.com ",
        phone: "",
        notes: "  Notes  ",
      }),
    ).toEqual({
      name: "Northstar",
      type: "AGENCY",
      emailDomain: "northstaragency.com",
      notes: "Notes",
    });
  });

  it("maps an existing partner into editable draft values", () => {
    expect(
      partnerDraftFromRecord({
        name: "Northstar",
        type: "AGENCY",
        website: null,
        emailDomain: "northstaragency.com",
        phone: null,
        notes: "Notes",
      }),
    ).toEqual({
      name: "Northstar",
      type: "AGENCY",
      website: "",
      emailDomain: "northstaragency.com",
      phone: "",
      notes: "Notes",
    });
  });
});

describe("partner contact form helpers", () => {
  it("trims contact draft values and omits empty optional fields", () => {
    expect(
      contactDraftToMutationInput({
        firstName: " Mara ",
        lastName: "",
        email: " Mara@Example.com ",
        phone: " ",
        role: " Talent Lead ",
        notes: "",
        isPrimary: true,
      }),
    ).toEqual({
      firstName: "Mara",
      email: "Mara@Example.com",
      role: "Talent Lead",
      isPrimary: true,
    });
  });

  it("maps an existing contact into editable draft values", () => {
    expect(
      contactDraftFromRecord({
        firstName: "Mara",
        lastName: null,
        email: "mara@example.com",
        phone: null,
        role: "Talent Lead",
        notes: null,
        isPrimary: true,
      }),
    ).toEqual({
      firstName: "Mara",
      lastName: "",
      email: "mara@example.com",
      phone: "",
      role: "Talent Lead",
      notes: "",
      isPrimary: true,
    });
  });
});
