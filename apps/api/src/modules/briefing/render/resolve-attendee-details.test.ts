import type { AttendeeCustomFieldValueData } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import type { BriefingCustomField, BriefingData } from "./briefing-data";
import { resolveAttendeeDetailsBlock } from "./resolve-attendee-details";

const data = (
  over: {
    name?: string;
    email?: string | null;
    guestlistName?: string;
    customFields?: BriefingCustomField[];
  } = {},
): BriefingData => ({
  attendee: {
    name: over.name ?? "Ada Lovelace",
    email: over.email === undefined ? "ada@example.com" : over.email,
  } as unknown as BriefingData["attendee"],
  guestlist: {
    id: "gl-1",
    name: over.guestlistName ?? "Crew",
  } as unknown as BriefingData["guestlist"],
  event: {} as unknown as BriefingData["event"],
  customFieldValues: new Map(),
  customFields: over.customFields ?? [],
  assignedItems: [],
  eventDates: [],
});

const cf = (
  label: string,
  value: AttendeeCustomFieldValueData,
): BriefingCustomField => ({ id: label, label, value });

describe("resolveAttendeeDetailsBlock", () => {
  it("resolves the standard rows (Attendee, Partner, Email)", () => {
    const block = resolveAttendeeDetailsBlock(
      { showCustomFields: true },
      data(),
    );
    expect(block?.rows).toEqual([
      { label: "Attendee", value: "Ada Lovelace" },
      { label: "Partner", value: "Crew" },
      { label: "Email", value: "ada@example.com" },
    ]);
  });

  it("includes custom fields with values, omitting empty/null ones", () => {
    const block = resolveAttendeeDetailsBlock(
      { showCustomFields: true },
      data({
        customFields: [
          cf("Company", "Acme"),
          cf("Role", ""),
          cf("Diet", null),
          cf("Sizes", ["M", "L"]),
        ],
      }),
    );
    expect(block?.rows).toEqual([
      { label: "Attendee", value: "Ada Lovelace" },
      { label: "Partner", value: "Crew" },
      { label: "Email", value: "ada@example.com" },
      { label: "Company", value: "Acme" },
      { label: "Sizes", value: "M, L" },
    ]);
  });

  it("omits custom fields when showCustomFields is false", () => {
    const block = resolveAttendeeDetailsBlock(
      { showCustomFields: false },
      data({ customFields: [cf("Company", "Acme")] }),
    );
    expect(block?.rows.some((row) => row.label === "Company")).toBe(false);
  });

  it("omits missing standard fields (no empty rows)", () => {
    const block = resolveAttendeeDetailsBlock(
      { showCustomFields: true },
      data({ email: null }),
    );
    expect(block?.rows.map((row) => row.label)).toEqual([
      "Attendee",
      "Partner",
    ]);
  });

  it("returns null (omit block) when nothing resolves", () => {
    const block = resolveAttendeeDetailsBlock(
      { showCustomFields: true },
      data({ name: "", email: null, guestlistName: "" }),
    );
    expect(block).toBeNull();
  });

  it("defaults heading to null and density to comfortable", () => {
    const block = resolveAttendeeDetailsBlock(
      { showCustomFields: true },
      data(),
    );
    expect(block?.heading).toBeNull();
    expect(block?.density).toBe("comfortable");
  });

  it("passes through a trimmed heading and the chosen density", () => {
    const block = resolveAttendeeDetailsBlock(
      {
        showCustomFields: true,
        heading: "  General information  ",
        density: "compact",
      },
      data(),
    );
    expect(block?.heading).toBe("General information");
    expect(block?.density).toBe("compact");
  });

  it("preserves long values (no truncation)", () => {
    const long = "x".repeat(500);
    const block = resolveAttendeeDetailsBlock(
      { showCustomFields: true },
      data({ customFields: [cf("Bio", long)] }),
    );
    expect(block?.rows.find((row) => row.label === "Bio")?.value).toBe(long);
  });
});
