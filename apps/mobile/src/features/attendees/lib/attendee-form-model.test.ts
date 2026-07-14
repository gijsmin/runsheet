import { describe, expect, it } from "vitest";
import type { StoredCustomField } from "../attendee.types";
import {
  isEmptyPatch,
  isKnownCustomFieldType,
  pickerPresentation,
  toCreatePayload,
  toUpdatePatch,
  validateAttendeeForm,
} from "./attendee-form-model";

describe("pickerPresentation", () => {
  it("uses a sheet only above six options", () => {
    expect(pickerPresentation(6)).toBe("inline");
    expect(pickerPresentation(7)).toBe("sheet");
  });
});

describe("isKnownCustomFieldType", () => {
  it("accepts the supported types case-insensitively and rejects others", () => {
    expect(isKnownCustomFieldType("SELECT")).toBe(true);
    expect(isKnownCustomFieldType("long_text")).toBe(true);
    expect(isKnownCustomFieldType("rating")).toBe(false);
  });
});

const field = (
  id: string,
  overrides: Partial<StoredCustomField> = {},
): StoredCustomField => ({
  id,
  label: id,
  key: id,
  type: "TEXT",
  required: false,
  options: null,
  sortOrder: 0,
  status: "ACTIVE",
  ...overrides,
});

const baseValues = {
  name: "Ada Lovelace",
  email: "",
  guestlistId: "gl-1",
  eventDateIds: [],
  customFieldValues: {},
};

describe("validateAttendeeForm", () => {
  it("accepts a minimal valid form and normalizes the email away when empty", () => {
    const result = validateAttendeeForm({
      values: baseValues,
      customFields: [],
      eventDateCount: 1,
    });
    if (!result.ok) throw new Error("expected ok");
    expect(result.values).toMatchObject({
      name: "Ada Lovelace",
      email: null,
      guestlistId: "gl-1",
    });
  });

  it("rejects missing name, bad email, and missing guestlist", () => {
    const result = validateAttendeeForm({
      values: {
        ...baseValues,
        name: "  ",
        email: "not-an-email",
        guestlistId: null,
      },
      customFields: [],
      eventDateCount: 1,
    });
    if (result.ok) throw new Error("expected errors");
    expect(result.errors.name).toBeDefined();
    expect(result.errors.email).toBeDefined();
    expect(result.errors.guestlistId).toBeDefined();
  });

  it("requires a date selection on multi-date events", () => {
    const single = validateAttendeeForm({
      values: baseValues,
      customFields: [],
      eventDateCount: 1,
    });
    expect(single.ok).toBe(true);
    const multi = validateAttendeeForm({
      values: baseValues,
      customFields: [],
      eventDateCount: 3,
    });
    if (multi.ok) throw new Error("expected errors");
    expect(multi.errors.eventDateIds).toBeDefined();
  });

  it("enforces required custom fields via the shared normalizer", () => {
    const result = validateAttendeeForm({
      values: baseValues,
      customFields: [field("cf-1", { required: true })],
      eventDateCount: 1,
    });
    if (result.ok) throw new Error("expected errors");
    expect(result.errors.customFields?.["cf-1"]).toBe("This field is required");

    const filled = validateAttendeeForm({
      values: {
        ...baseValues,
        customFieldValues: { "cf-1": "  Stage crew  " },
      },
      customFields: [field("cf-1", { required: true })],
      eventDateCount: 1,
    });
    if (!filled.ok) throw new Error("expected ok");
    expect(filled.values.customFieldValues).toEqual([
      { customFieldId: "cf-1", value: "Stage crew" },
    ]);
  });

  it("validates select options against the stored definition", () => {
    const select = field("cf-sel", {
      type: "SELECT",
      options: ["A", "B"],
      required: false,
    });
    const bad = validateAttendeeForm({
      values: { ...baseValues, customFieldValues: { "cf-sel": "C" } },
      customFields: [select],
      eventDateCount: 1,
    });
    expect(bad.ok).toBe(false);
    const good = validateAttendeeForm({
      values: { ...baseValues, customFieldValues: { "cf-sel": "A" } },
      customFields: [select],
      eventDateCount: 1,
    });
    expect(good.ok).toBe(true);
  });
});

describe("payload builders", () => {
  it("create payload omits a null email", () => {
    const result = validateAttendeeForm({
      values: baseValues,
      customFields: [],
      eventDateCount: 1,
    });
    if (!result.ok) throw new Error("expected ok");
    expect(toCreatePayload(result.values)).toEqual({
      guestlistId: "gl-1",
      name: "Ada Lovelace",
      eventDateIds: [],
      customFieldValues: [],
    });
  });

  it("update patch carries only changed fields, email clear as explicit null", () => {
    const result = validateAttendeeForm({
      values: { ...baseValues, name: "New Name", email: "" },
      customFields: [],
      eventDateCount: 1,
    });
    if (!result.ok) throw new Error("expected ok");
    const patch = toUpdatePatch(result.values, {
      name: "Old Name",
      email: "old@example.com",
      guestlistId: "gl-1",
      eventDateIds: [],
      customFieldValues: new Map(),
    });
    expect(patch).toEqual({ name: "New Name", email: null });

    const noop = toUpdatePatch(result.values, {
      name: "New Name",
      email: null,
      guestlistId: "gl-1",
      eventDateIds: [],
      customFieldValues: new Map(),
    });
    expect(isEmptyPatch(noop)).toBe(true);
  });
});
