import type { AttendeeCustomFieldValueData } from "@runsheet/database";
import type { AttendeeDetailsField } from "@runsheet/validation";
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
  key: string = label,
): BriefingCustomField => ({ id: label, key, label, value });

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

  // --- Configured `fields` path (authoritative) ---------------------------

  it("renders configured fields in order and skips hidden ones", () => {
    const block = resolveAttendeeDetailsBlock(
      {
        showCustomFields: true, // ignored in the configured path
        fields: [
          {
            id: "1",
            label: "Email",
            source: { type: "variable", scope: "attendee", key: "email" },
            visible: true,
          },
          {
            id: "2",
            label: "Name",
            source: { type: "variable", scope: "attendee", key: "fullName" },
            visible: true,
          },
          {
            id: "3",
            label: "Hidden",
            source: { type: "variable", scope: "guestlist", key: "name" },
            visible: false,
          },
        ],
      },
      data({ customFields: [cf("Company", "Acme", "company")] }),
    );
    // In order, hidden skipped, and showCustomFields does NOT auto-append.
    expect(block?.rows).toEqual([
      { label: "Email", value: "ada@example.com" },
      { label: "Name", value: "Ada Lovelace" },
    ]);
  });

  it("expands a customFields/all row into one row per custom field", () => {
    const block = resolveAttendeeDetailsBlock(
      {
        showCustomFields: false,
        fields: [
          {
            id: "cf",
            label: "Custom fields",
            source: { type: "customFields", mode: "all" },
            visible: true,
          },
        ],
      },
      data({
        customFields: [
          cf("Company", "Acme", "company"),
          cf("Diet", null, "diet"),
        ],
      }),
    );
    // Diet (null) is skipped; the group expands to the resolved fields only.
    expect(block?.rows).toEqual([{ label: "Company", value: "Acme" }]);
  });

  it("resolves a specific custom field by its stable key", () => {
    const block = resolveAttendeeDetailsBlock(
      {
        showCustomFields: false,
        fields: [
          {
            id: "1",
            label: "Company",
            source: { type: "customField", key: "company" },
            visible: true,
          },
        ],
      },
      // The definition label differs; resolution is by key, not label.
      data({ customFields: [cf("Company Name", "Acme", "company")] }),
    );
    expect(block?.rows).toEqual([{ label: "Company", value: "Acme" }]);
  });

  it("skips a missing custom field by default, keeps it with showWhenEmpty", () => {
    const fields = (showWhenEmpty?: boolean): AttendeeDetailsField[] => [
      {
        id: "1",
        label: "Company",
        source: { type: "customField", key: "absent" },
        visible: true,
        ...(showWhenEmpty ? { showWhenEmpty } : {}),
      },
      {
        id: "2",
        label: "Name",
        source: { type: "variable", scope: "attendee", key: "fullName" },
        visible: true,
      },
    ];
    const skipped = resolveAttendeeDetailsBlock(
      { showCustomFields: false, fields: fields() },
      data(),
    );
    expect(skipped?.rows).toEqual([{ label: "Name", value: "Ada Lovelace" }]);

    const kept = resolveAttendeeDetailsBlock(
      { showCustomFields: false, fields: fields(true) },
      data(),
    );
    expect(kept?.rows).toEqual([
      { label: "Company", value: "" },
      { label: "Name", value: "Ada Lovelace" },
    ]);
  });

  it("resolves an off-catalog variable to empty without crashing", () => {
    const block = resolveAttendeeDetailsBlock(
      {
        showCustomFields: false,
        fields: [
          {
            id: "1",
            label: "Phone",
            source: { type: "variable", scope: "attendee", key: "phone" },
            visible: true,
            showWhenEmpty: true,
          },
        ],
      },
      data(),
    );
    expect(block?.rows).toEqual([{ label: "Phone", value: "" }]);
  });

  it("never emits [object Object] for an object custom-field value", () => {
    const block = resolveAttendeeDetailsBlock(
      { showCustomFields: true },
      data({
        customFields: [
          cf("Meta", { x: 1 } as unknown as AttendeeCustomFieldValueData),
        ],
      }),
    );
    expect(
      block?.rows.some((row) => row.value.includes("[object Object]")),
    ).toBe(false);
    // Object → "" → skipped (no empty row in the legacy path).
    expect(block?.rows.some((row) => row.label === "Meta")).toBe(false);
  });
});
