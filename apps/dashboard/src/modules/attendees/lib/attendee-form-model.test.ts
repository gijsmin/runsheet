import { describe, expect, it } from "vitest";
import {
  type AttendeeIdentityDraft,
  buildCreateInput,
  buildFieldValueState,
  buildUpdateInput,
  type CustomFieldValueEntry,
  customFieldValuesEqual,
  emptyValueForType,
  type FieldValueState,
  fieldValueReducer,
  getActiveCustomFields,
  getCustomFieldSaveDecision,
  getIdentityFieldDecision,
  isEmptyUpdate,
  normalizeFieldValues,
  parseFieldOptions,
  toCustomFieldType,
  toValueEntries,
  validateAttendeeIdentity,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/** Minimal `CustomFieldRecord` builder; only the fields the model reads matter. */
const field = (
  overrides: Partial<CustomFieldRecord> &
    Pick<CustomFieldRecord, "id" | "type">,
): CustomFieldRecord =>
  ({
    label: overrides.id,
    required: false,
    sticky: false,
    sortOrder: 0,
    description: null,
    options: null,
    defaultValue: null,
    status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  }) as CustomFieldRecord;

const selectOptions = [
  { value: "a", label: "Alpha", sortOrder: 1 },
  { value: "b", label: "Beta", sortOrder: 0 },
];

// The editor surfaces i18n keys verbatim, so the identity `t` keeps assertions readable.
const identity = (key: string): string => key;

describe("toCustomFieldType", () => {
  it("maps every GraphQL enum to the lowercase validation type", () => {
    expect(toCustomFieldType("TEXT")).toBe("text");
    expect(toCustomFieldType("LONG_TEXT")).toBe("long_text");
    expect(toCustomFieldType("MULTI_SELECT")).toBe("multi_select");
    expect(toCustomFieldType("CHECKBOX")).toBe("checkbox");
  });
});

describe("parseFieldOptions", () => {
  it("parses and sorts options by sortOrder", () => {
    expect(parseFieldOptions(selectOptions)).toEqual([
      { value: "b", label: "Beta", sortOrder: 0 },
      { value: "a", label: "Alpha", sortOrder: 1 },
    ]);
  });

  it("returns an empty array for non-array / malformed options", () => {
    expect(parseFieldOptions(null)).toEqual([]);
    expect(parseFieldOptions("nope")).toEqual([]);
    expect(parseFieldOptions([{ value: 1 }])).toEqual([]);
  });
});

describe("getActiveCustomFields", () => {
  it("keeps only ACTIVE fields, sorted", () => {
    const fields = [
      field({ id: "c", type: "TEXT", sortOrder: 2 }),
      field({ id: "a", type: "TEXT", sortOrder: 0 }),
      field({ id: "archived", type: "TEXT", sortOrder: 1, status: "ARCHIVED" }),
    ];
    expect(getActiveCustomFields(fields).map((f) => f.id)).toEqual(["a", "c"]);
  });
});

describe("emptyValueForType", () => {
  it("uses false for checkbox, [] for multi_select, null otherwise", () => {
    expect(emptyValueForType("CHECKBOX")).toBe(false);
    expect(emptyValueForType("MULTI_SELECT")).toEqual([]);
    expect(emptyValueForType("TEXT")).toBeNull();
  });
});

describe("buildFieldValueState", () => {
  it("seeds every active field, with stored values winning", () => {
    const fields = [
      field({ id: "name", type: "TEXT" }),
      field({ id: "vip", type: "CHECKBOX" }),
      field({ id: "tags", type: "MULTI_SELECT" }),
    ];
    const stored: CustomFieldValueEntry[] = [
      { customFieldId: "name", value: "Ada" },
      { customFieldId: "vip", value: true },
    ];
    expect(buildFieldValueState(fields, stored)).toEqual({
      name: "Ada",
      vip: true,
      tags: [],
    });
  });

  it("coerces mismatched stored values defensively", () => {
    const fields = [field({ id: "tags", type: "MULTI_SELECT" })];
    const state = buildFieldValueState(fields, [
      { customFieldId: "tags", value: ["a", 2, "b"] as never },
    ]);
    expect(state.tags).toEqual(["a", "b"]);
  });
});

describe("toValueEntries", () => {
  it("flattens loaded value rows into editor entries", () => {
    expect(
      toValueEntries([
        { customField: { id: "name" }, value: "Ada" },
        { customField: { id: "n" }, value: 3 },
      ]),
    ).toEqual([
      { customFieldId: "name", value: "Ada" },
      { customFieldId: "n", value: 3 },
    ]);
  });
});

describe("fieldValueReducer", () => {
  const base: FieldValueState = { a: null, tags: [] };

  it("sets a scalar value", () => {
    expect(
      fieldValueReducer(base, { type: "set", customFieldId: "a", value: "x" }),
    ).toEqual({
      a: "x",
      tags: [],
    });
  });

  it("toggles a multi_select option on then off", () => {
    const added = fieldValueReducer(base, {
      type: "toggleMulti",
      customFieldId: "tags",
      option: "a",
    });
    expect(added.tags).toEqual(["a"]);
    const removed = fieldValueReducer(added, {
      type: "toggleMulti",
      customFieldId: "tags",
      option: "a",
    });
    expect(removed.tags).toEqual([]);
  });

  it("toggleMulti from a non-array value starts a fresh list", () => {
    const next = fieldValueReducer(
      { tags: null },
      { type: "toggleMulti", customFieldId: "tags", option: "a" },
    );
    expect(next.tags).toEqual(["a"]);
  });

  it("resets to a provided state", () => {
    expect(fieldValueReducer(base, { type: "reset", state: { z: 1 } })).toEqual(
      {
        z: 1,
      },
    );
  });
});

describe("normalizeFieldValues", () => {
  it("fails a required field left empty and passes optional empties as null", () => {
    const fields = [
      field({ id: "req", type: "TEXT", required: true }),
      field({ id: "opt", type: "TEXT" }),
    ];
    const result = normalizeFieldValues(fields, { req: "", opt: "" }, identity);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.req).toBe("attendees.fields.errors.required");
      expect(result.errors.opt).toBeUndefined();
    }
  });

  it("normalizes optional empty to null when the rest is valid", () => {
    const fields = [field({ id: "opt", type: "TEXT" })];
    const result = normalizeFieldValues(fields, { opt: "   " }, identity);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.entries).toEqual([{ customFieldId: "opt", value: null }]);
    }
  });

  it("accepts a select value in options and rejects one outside it", () => {
    const fields = [
      field({
        id: "sel",
        type: "SELECT",
        options: selectOptions,
        required: true,
      }),
    ];
    expect(normalizeFieldValues(fields, { sel: "a" }, identity).ok).toBe(true);
    const bad = normalizeFieldValues(fields, { sel: "zzz" }, identity);
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.sel).toBe("attendees.fields.errors.invalidOption");
    }
  });

  it("accepts a multi_select subset and dedupes; rejects unknown members", () => {
    const fields = [
      field({ id: "m", type: "MULTI_SELECT", options: selectOptions }),
    ];
    const ok = normalizeFieldValues(fields, { m: ["a", "a", "b"] }, identity);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.entries[0]?.value).toEqual(["a", "b"]);
    }
    const bad = normalizeFieldValues(fields, { m: ["a", "nope"] }, identity);
    expect(bad.ok).toBe(false);
  });

  it("treats checkbox false as a satisfied required value", () => {
    const fields = [field({ id: "agree", type: "CHECKBOX", required: true })];
    const result = normalizeFieldValues(fields, { agree: false }, identity);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.entries).toEqual([
        { customFieldId: "agree", value: false },
      ]);
    }
  });

  it("validates number, date, email, and phone types", () => {
    const fields = [
      field({ id: "n", type: "NUMBER" }),
      field({ id: "d", type: "DATE" }),
      field({ id: "e", type: "EMAIL" }),
      field({ id: "p", type: "PHONE" }),
    ];
    const ok = normalizeFieldValues(
      fields,
      { n: 42, d: "2026-05-30", e: "ADA@Example.com", p: " +1 555 " },
      identity,
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.entries).toEqual([
        { customFieldId: "n", value: 42 },
        { customFieldId: "d", value: "2026-05-30" },
        { customFieldId: "e", value: "ada@example.com" },
        { customFieldId: "p", value: "+1 555" },
      ]);
    }

    const badNumber = normalizeFieldValues(
      fields,
      { n: "x" as never },
      identity,
    );
    expect(badNumber.ok).toBe(false);
    const badDate = normalizeFieldValues(
      [field({ id: "d", type: "DATE" })],
      { d: "30-05-2026" },
      identity,
    );
    expect(badDate.ok).toBe(false);
    const badEmail = normalizeFieldValues(
      [field({ id: "e", type: "EMAIL" })],
      { e: "not-an-email" },
      identity,
    );
    expect(badEmail.ok).toBe(false);
  });

  it("coerces a numeric string for number fields (editor holds raw strings)", () => {
    const fields = [field({ id: "n", type: "NUMBER" })];
    const ok = normalizeFieldValues(fields, { n: " 3.5 " }, identity);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.entries).toEqual([{ customFieldId: "n", value: 3.5 }]);
    }
    const blankOptional = normalizeFieldValues(fields, { n: "  " }, identity);
    expect(blankOptional.ok).toBe(true);
    if (blankOptional.ok) {
      expect(blankOptional.entries).toEqual([
        { customFieldId: "n", value: null },
      ]);
    }
    const nonNumeric = normalizeFieldValues(fields, { n: "abc" }, identity);
    expect(nonNumeric.ok).toBe(false);
  });
});

const draft = (
  overrides: Partial<AttendeeIdentityDraft> = {},
): AttendeeIdentityDraft => ({
  name: "Ada Lovelace",
  email: "",
  guestlistId: "11111111-1111-4111-8111-111111111111",
  ...overrides,
});

describe("validateAttendeeIdentity", () => {
  it("requires a non-empty name", () => {
    expect(
      validateAttendeeIdentity(draft({ name: "   " }), {
        requireGuestlist: true,
      }).name,
    ).toBe("attendees.formErrors.nameRequired");
  });

  it("rejects an overlong name", () => {
    expect(
      validateAttendeeIdentity(draft({ name: "x".repeat(121) }), {
        requireGuestlist: true,
      }).name,
    ).toBe("attendees.formErrors.nameTooLong");
  });

  it("accepts an empty email but rejects a malformed one", () => {
    expect(
      validateAttendeeIdentity(draft({ email: "" }), {
        requireGuestlist: true,
      }).email,
    ).toBeUndefined();
    expect(
      validateAttendeeIdentity(draft({ email: "nope" }), {
        requireGuestlist: true,
      }).email,
    ).toBe("attendees.formErrors.emailInvalid");
  });

  it("requires a guestlist only when requireGuestlist is set", () => {
    expect(
      validateAttendeeIdentity(draft({ guestlistId: "" }), {
        requireGuestlist: true,
      }).guestlistId,
    ).toBe("attendees.formErrors.guestlistRequired");
    expect(
      validateAttendeeIdentity(draft({ guestlistId: "" }), {
        requireGuestlist: false,
      }).guestlistId,
    ).toBeUndefined();
  });
});

describe("buildCreateInput", () => {
  it("trims name, omits a blank email, and carries values", () => {
    const input = buildCreateInput(draft({ name: "  Ada  ", email: "" }), [
      { customFieldId: "f", value: "v" },
    ]);
    expect(input).toEqual({
      guestlistId: "11111111-1111-4111-8111-111111111111",
      name: "Ada",
      customFieldValues: [{ customFieldId: "f", value: "v" }],
    });
    expect("email" in input).toBe(false);
  });

  it("includes a trimmed email when present", () => {
    const input = buildCreateInput(draft({ email: "  a@b.co " }), []);
    expect(input.email).toBe("a@b.co");
  });
});

describe("buildUpdateInput", () => {
  const initial = draft({ name: "Ada", email: "a@b.co" });

  it("only includes changed fields", () => {
    const patch = buildUpdateInput(
      draft({ name: "Grace", email: "a@b.co" }),
      initial,
      {
        customFieldValues: [],
        customFieldValuesChanged: false,
      },
    );
    expect(patch).toEqual({ name: "Grace" });
  });

  it("clears email with explicit null", () => {
    const patch = buildUpdateInput(draft({ name: "Ada", email: "" }), initial, {
      customFieldValues: [],
      customFieldValuesChanged: false,
    });
    expect(patch).toEqual({ email: null });
  });

  it("includes custom field values only when they changed", () => {
    const patch = buildUpdateInput(initial, initial, {
      customFieldValues: [{ customFieldId: "f", value: "v" }],
      customFieldValuesChanged: true,
    });
    expect(patch).toEqual({
      customFieldValues: [{ customFieldId: "f", value: "v" }],
    });
  });

  it("produces an empty patch when nothing changed", () => {
    const patch = buildUpdateInput(initial, initial, {
      customFieldValues: [],
      customFieldValuesChanged: false,
    });
    expect(isEmptyUpdate(patch)).toBe(true);
  });
});

describe("customFieldValuesEqual", () => {
  it("treats empty entries as absent on either side", () => {
    expect(
      customFieldValuesEqual(
        [{ customFieldId: "a", value: "x" }],
        [
          { customFieldId: "a", value: "x" },
          { customFieldId: "b", value: null },
          { customFieldId: "c", value: [] },
          { customFieldId: "d", value: "   " },
        ],
      ),
    ).toBe(true);
  });

  it("detects a changed scalar value", () => {
    expect(
      customFieldValuesEqual(
        [{ customFieldId: "a", value: "x" }],
        [{ customFieldId: "a", value: "y" }],
      ),
    ).toBe(false);
  });

  it("detects a changed multi_select selection regardless of empties", () => {
    expect(
      customFieldValuesEqual(
        [{ customFieldId: "m", value: ["a"] }],
        [{ customFieldId: "m", value: ["a", "b"] }],
      ),
    ).toBe(false);
    expect(
      customFieldValuesEqual(
        [{ customFieldId: "m", value: ["a", "b"] }],
        [{ customFieldId: "m", value: ["a", "b"] }],
      ),
    ).toBe(true);
  });

  it("detects a newly added value", () => {
    expect(
      customFieldValuesEqual([], [{ customFieldId: "a", value: "x" }]),
    ).toBe(false);
  });
});

describe("getIdentityFieldDecision", () => {
  it("no-ops an unchanged (trimmed) name and email", () => {
    expect(getIdentityFieldDecision("name", " Ada ", "Ada")).toEqual({
      kind: "noop",
    });
    expect(getIdentityFieldDecision("email", "a@b.co", "a@b.co")).toEqual({
      kind: "noop",
    });
  });

  it("rejects an empty or overlong name", () => {
    expect(getIdentityFieldDecision("name", "   ", "Ada")).toEqual({
      kind: "invalid",
      errorKey: "attendees.formErrors.nameRequired",
    });
    expect(getIdentityFieldDecision("name", "x".repeat(121), "Ada")).toEqual({
      kind: "invalid",
      errorKey: "attendees.formErrors.nameTooLong",
    });
  });

  it("saves a changed, trimmed name", () => {
    expect(getIdentityFieldDecision("name", "  Grace ", "Ada")).toEqual({
      kind: "save",
      input: { name: "Grace" },
    });
  });

  it("rejects a malformed email but allows clearing it to null", () => {
    expect(getIdentityFieldDecision("email", "nope", "a@b.co")).toEqual({
      kind: "invalid",
      errorKey: "attendees.formErrors.emailInvalid",
    });
    expect(getIdentityFieldDecision("email", "  ", "a@b.co")).toEqual({
      kind: "save",
      input: { email: null },
    });
  });

  it("saves a changed, trimmed email", () => {
    expect(getIdentityFieldDecision("email", "  new@b.co ", "a@b.co")).toEqual({
      kind: "save",
      input: { email: "new@b.co" },
    });
  });
});

describe("getCustomFieldSaveDecision", () => {
  const company = field({ id: "company", type: "TEXT" });
  const role = field({ id: "role", type: "TEXT" });
  const active = [company, role];

  it("invalidates the committed field without touching siblings", () => {
    const required = field({ id: "company", type: "TEXT", required: true });
    const decision = getCustomFieldSaveDecision(
      required,
      [required, role],
      { company: "", role: "Manager" },
      [{ customFieldId: "company", value: "Acme" }],
    );
    expect(decision.kind).toBe("invalid");
    if (decision.kind === "invalid") {
      expect(decision.errorKey).toBe("attendees.fields.errors.required");
    }
  });

  it("no-ops when the committed change leaves the value-set unchanged", () => {
    const decision = getCustomFieldSaveDecision(
      company,
      active,
      { company: "Acme", role: "Manager" },
      [
        { customFieldId: "company", value: "Acme" },
        { customFieldId: "role", value: "Manager" },
      ],
    );
    expect(decision.kind).toBe("noop");
  });

  it("builds the full value-set replacement for a valid change", () => {
    const decision = getCustomFieldSaveDecision(
      company,
      active,
      { company: "NewCo", role: "Manager" },
      [
        { customFieldId: "company", value: "Acme" },
        { customFieldId: "role", value: "Manager" },
      ],
    );
    expect(decision.kind).toBe("save");
    if (decision.kind === "save") {
      expect(decision.input).toEqual([
        { customFieldId: "company", value: "NewCo" },
        { customFieldId: "role", value: "Manager" },
      ]);
    }
    expect(decision.invalidFieldIds).toEqual([]);
  });

  it("preserves a half-typed invalid sibling's stored value and reports it", () => {
    const email = field({ id: "role", type: "EMAIL" });
    const decision = getCustomFieldSaveDecision(
      company,
      [company, email],
      { company: "NewCo", role: "not-an-email" },
      [
        { customFieldId: "company", value: "Acme" },
        { customFieldId: "role", value: "ok@b.co" },
      ],
    );
    expect(decision.kind).toBe("save");
    if (decision.kind === "save") {
      expect(decision.input).toEqual([
        { customFieldId: "company", value: "NewCo" },
        { customFieldId: "role", value: "ok@b.co" },
      ]);
    }
    expect(decision.invalidFieldIds).toEqual(["role"]);
  });
});
