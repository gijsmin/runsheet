import type { AttendeeCustomFieldValueData } from "@runsheet/database";
import {
  type AttendeeDetailsConfig,
  type AttendeeDetailsField,
  getDefaultAttendeeDetailsFields,
} from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import type {
  BriefingAssignedItem,
  BriefingCustomField,
  BriefingData,
} from "./briefing-data";
import { resolveAttendeeDetailsBlock } from "./resolve-attendee-details";

const data = (
  over: {
    name?: string;
    email?: string | null;
    guestlistName?: string;
    customFields?: BriefingCustomField[];
    assignedItems?: BriefingAssignedItem[];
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
  assignedItems: over.assignedItems ?? [],
  eventDates: [],
});

const cf = (
  label: string,
  value: AttendeeCustomFieldValueData,
  key: string = label,
): BriefingCustomField => ({ id: label, key, label, value });

const config = (
  over: Partial<AttendeeDetailsConfig> = {},
): AttendeeDetailsConfig => ({
  density: "comfortable",
  fields: getDefaultAttendeeDetailsFields(),
  ...over,
});

describe("resolveAttendeeDetailsBlock", () => {
  it("resolves the default rows", () => {
    const block = resolveAttendeeDetailsBlock(config(), data());
    expect(block?.rows).toEqual([
      { label: "Attendee", value: "Ada Lovelace" },
      { label: "Partner", value: "Crew" },
      { label: "Email", value: "ada@example.com" },
    ]);
  });

  it("includes custom fields with values, omitting empty/null ones", () => {
    const block = resolveAttendeeDetailsBlock(
      config(),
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

  it("omits missing standard fields (no empty rows)", () => {
    const block = resolveAttendeeDetailsBlock(config(), data({ email: null }));
    expect(block?.rows.map((row) => row.label)).toEqual([
      "Attendee",
      "Partner",
    ]);
  });

  it("keeps empty rows when the block opts in", () => {
    const block = resolveAttendeeDetailsBlock(
      config({ showWhenEmpty: true }),
      data({
        email: null,
        customFields: [cf("Diet", null, "diet")],
      }),
    );
    expect(block?.rows).toEqual([
      { label: "Attendee", value: "Ada Lovelace" },
      { label: "Partner", value: "Crew" },
      { label: "Email", value: "" },
      { label: "Diet", value: "" },
    ]);
  });

  it("returns null (omit block) when nothing resolves", () => {
    const block = resolveAttendeeDetailsBlock(
      config(),
      data({ name: "", email: null, guestlistName: "" }),
    );
    expect(block).toBeNull();
  });

  it("defaults heading to null and density to comfortable", () => {
    const block = resolveAttendeeDetailsBlock(config(), data());
    expect(block?.heading).toBeNull();
    expect(block?.density).toBe("comfortable");
  });

  it("passes through a trimmed heading and the chosen density", () => {
    const block = resolveAttendeeDetailsBlock(
      config({
        heading: "  General information  ",
        density: "compact",
      }),
      data(),
    );
    expect(block?.heading).toBe("General information");
    expect(block?.density).toBe("compact");
  });

  it("preserves long values (no truncation)", () => {
    const long = "x".repeat(500);
    const block = resolveAttendeeDetailsBlock(
      config(),
      data({ customFields: [cf("Bio", long)] }),
    );
    expect(block?.rows.find((row) => row.label === "Bio")?.value).toBe(long);
  });

  it("renders configured fields in order and skips hidden ones", () => {
    const block = resolveAttendeeDetailsBlock(
      config({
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
      }),
      data({ customFields: [cf("Company", "Acme", "company")] }),
    );
    expect(block?.rows).toEqual([
      { label: "Email", value: "ada@example.com" },
      { label: "Name", value: "Ada Lovelace" },
    ]);
  });

  it("expands a customFields/all row into one row per custom field", () => {
    const block = resolveAttendeeDetailsBlock(
      config({
        fields: [
          {
            id: "cf",
            label: "Custom fields",
            source: { type: "customFields", mode: "all" },
            visible: true,
          },
        ],
      }),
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
      config({
        fields: [
          {
            id: "1",
            label: "Company",
            source: { type: "customField", key: "company" },
            visible: true,
          },
        ],
      }),
      // The definition label differs; resolution is by key, not label.
      data({ customFields: [cf("Company Name", "Acme", "company")] }),
    );
    expect(block?.rows).toEqual([{ label: "Company", value: "Acme" }]);
  });

  it("resolves an assigned item list row", () => {
    const block = resolveAttendeeDetailsBlock(
      config({
        fields: [
          {
            id: "items",
            label: "Assigned items",
            source: { type: "variable", scope: "assignedItems", key: "list" },
            visible: true,
          },
        ],
      }),
      data({
        assignedItems: [
          {
            itemId: "i1",
            itemName: "Token",
            note: null,
            category: "credential",
            status: "approved",
            eventDateId: null,
          },
          {
            itemId: "i2",
            itemName: "Pass",
            note: null,
            category: null,
            status: "approved",
            eventDateId: null,
          },
        ],
      }),
    );
    expect(block?.rows).toEqual([
      {
        label: "Assigned items",
        value: "Token, Pass",
        valueKind: "assigned_items",
      },
    ]);
  });

  it("marks assigned-item rows by source, not by the visible label", () => {
    const block = resolveAttendeeDetailsBlock(
      config({
        fields: [
          {
            id: "items",
            label: "ASSIGNEDITEMS",
            source: { type: "variable", scope: "assignedItems", key: "list" },
            visible: true,
          },
        ],
      }),
      data({
        assignedItems: [
          {
            itemId: "i1",
            itemName: "Token",
            note: null,
            category: "credential",
            status: "approved",
            eventDateId: null,
          },
        ],
      }),
    );
    expect(block?.rows).toEqual([
      {
        label: "ASSIGNEDITEMS",
        value: "Token",
        valueKind: "assigned_items",
      },
    ]);
  });

  it("skips a missing custom field by default", () => {
    const fields: AttendeeDetailsField[] = [
      {
        id: "1",
        label: "Company",
        source: { type: "customField", key: "absent" },
        visible: true,
      },
      {
        id: "2",
        label: "Name",
        source: { type: "variable", scope: "attendee", key: "fullName" },
        visible: true,
      },
    ];
    const block = resolveAttendeeDetailsBlock(config({ fields }), data());
    expect(block?.rows).toEqual([{ label: "Name", value: "Ada Lovelace" }]);
  });

  it("keeps configured empty rows when the block opts in", () => {
    const block = resolveAttendeeDetailsBlock(
      config({
        showWhenEmpty: true,
        fields: [
          {
            id: "1",
            label: "Company",
            source: { type: "customField", key: "absent" },
            visible: true,
          },
        ],
      }),
      data(),
    );
    expect(block?.rows).toEqual([{ label: "Company", value: "" }]);
  });

  it("resolves an off-catalog variable to empty without crashing", () => {
    const block = resolveAttendeeDetailsBlock(
      config({
        showWhenEmpty: true,
        fields: [
          {
            id: "1",
            label: "Phone",
            source: { type: "variable", scope: "attendee", key: "phone" },
            visible: true,
          },
        ],
      }),
      data(),
    );
    expect(block?.rows).toEqual([{ label: "Phone", value: "" }]);
  });

  it("never emits [object Object] for an object custom-field value", () => {
    const block = resolveAttendeeDetailsBlock(
      config(),
      data({
        customFields: [
          cf("Meta", { x: 1 } as unknown as AttendeeCustomFieldValueData),
        ],
      }),
    );
    expect(
      block?.rows.some((row) => row.value.includes("[object Object]")),
    ).toBe(false);
    // Object → "" → skipped.
    expect(block?.rows.some((row) => row.label === "Meta")).toBe(false);
  });
});
