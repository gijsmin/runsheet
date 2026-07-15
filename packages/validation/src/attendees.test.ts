import { describe, expect, it } from "vitest";
import {
  addRelatedAttendeeInputSchema,
  assignItemInputSchema,
  createAttendeeInputSchema,
  createAttendeeRemarkInputSchema,
  formatAttendeeDisplayId,
  normalizeAttendeeCustomFieldValue,
  parseAttendeeDisplayId,
  setAttendeeCustomFieldValuesInputSchema,
  updateAttendeeInputSchema,
  updateAttendeeRemarkInputSchema,
} from "./attendees";
import type { CustomFieldOption } from "./guestlists";

const GUESTLIST_ID = "11111111-1111-4111-8111-111111111111";
const FIELD_ID = "22222222-2222-4222-8222-222222222222";
const ITEM_ID = "33333333-3333-4333-8333-333333333333";
const EVENT_DATE_ID = "44444444-4444-4444-8444-444444444444";
const ATTENDEE_ID = "55555555-5555-4555-8555-555555555555";

const options = (...values: string[]): CustomFieldOption[] =>
  values.map((value, index) => ({ value, label: value, sortOrder: index }));

describe("createAttendeeInputSchema", () => {
  it("trims name and accepts an optional email", () => {
    const parsed = createAttendeeInputSchema.parse({
      guestlistId: GUESTLIST_ID,
      name: "  Ada Lovelace  ",
      email: "  ADA@example.com ",
    });
    expect(parsed.name).toBe("Ada Lovelace");
    expect(parsed.email).toBe("ada@example.com");
    expect(parsed.customFieldValues).toEqual([]);
  });

  it("allows omitting email", () => {
    const parsed = createAttendeeInputSchema.parse({
      guestlistId: GUESTLIST_ID,
      name: "Grace",
    });
    expect(parsed.email).toBeUndefined();
  });

  it("rejects an empty or overlong name", () => {
    expect(() =>
      createAttendeeInputSchema.parse({
        guestlistId: GUESTLIST_ID,
        name: "   ",
      }),
    ).toThrow();
    expect(() =>
      createAttendeeInputSchema.parse({
        guestlistId: GUESTLIST_ID,
        name: "x".repeat(121),
      }),
    ).toThrow();
  });

  it("rejects a malformed email when present", () => {
    expect(() =>
      createAttendeeInputSchema.parse({
        guestlistId: GUESTLIST_ID,
        name: "Ada",
        email: "not-an-email",
      }),
    ).toThrow();
  });

  it("rejects a non-uuid guestlist id", () => {
    expect(() =>
      createAttendeeInputSchema.parse({ guestlistId: "nope", name: "Ada" }),
    ).toThrow();
  });

  it("rejects source, status, displayNumber, or order fields", () => {
    for (const extra of [
      { source: "order_portal" },
      { status: "pending" },
      { displayNumber: 7 },
      { orderId: ITEM_ID },
    ]) {
      expect(() =>
        createAttendeeInputSchema.parse({
          guestlistId: GUESTLIST_ID,
          name: "Ada",
          ...extra,
        } as Record<string, unknown>),
      ).toThrow();
    }
  });

  it("accepts custom field value entries with arbitrary value payloads", () => {
    const parsed = createAttendeeInputSchema.parse({
      guestlistId: GUESTLIST_ID,
      name: "Ada",
      customFieldValues: [
        { customFieldId: FIELD_ID, value: "Acme" },
        { customFieldId: ATTENDEE_ID, value: null },
      ],
    });
    expect(parsed.customFieldValues).toHaveLength(2);
  });
});

describe("updateAttendeeInputSchema", () => {
  it("requires at least one field", () => {
    expect(() => updateAttendeeInputSchema.parse({})).toThrow();
  });

  it("leaves omitted fields out of the parsed result", () => {
    const parsed = updateAttendeeInputSchema.parse({ name: "New name" });
    expect(parsed).toEqual({ name: "New name" });
    expect(parsed).not.toHaveProperty("email");
    expect(parsed).not.toHaveProperty("guestlistId");
  });

  it("clears email with an explicit null", () => {
    const parsed = updateAttendeeInputSchema.parse({ email: null });
    expect(parsed.email).toBeNull();
  });

  it("normalizes a provided email", () => {
    const parsed = updateAttendeeInputSchema.parse({ email: "  ME@x.io " });
    expect(parsed.email).toBe("me@x.io");
  });

  it("rejects a malformed email", () => {
    expect(() => updateAttendeeInputSchema.parse({ email: "bad" })).toThrow();
  });

  it("accepts a guestlist change and custom field values", () => {
    const parsed = updateAttendeeInputSchema.parse({
      guestlistId: GUESTLIST_ID,
      customFieldValues: [{ customFieldId: FIELD_ID, value: 5 }],
    });
    expect(parsed.guestlistId).toBe(GUESTLIST_ID);
    expect(parsed.customFieldValues).toHaveLength(1);
  });

  it("rejects source/status/displayNumber", () => {
    for (const extra of [
      { source: "order_portal" },
      { status: "declined" },
      { displayNumber: 9 },
    ]) {
      expect(() =>
        updateAttendeeInputSchema.parse({
          name: "Ada",
          ...extra,
        } as Record<string, unknown>),
      ).toThrow();
    }
  });
});

describe("setAttendeeCustomFieldValuesInputSchema", () => {
  it("accepts a list of value entries", () => {
    const parsed = setAttendeeCustomFieldValuesInputSchema.parse({
      values: [
        { customFieldId: FIELD_ID, value: "x" },
        { customFieldId: ATTENDEE_ID, value: ["a", "b"] },
      ],
    });
    expect(parsed.values).toHaveLength(2);
  });

  it("accepts an empty list (clearing all values)", () => {
    const parsed = setAttendeeCustomFieldValuesInputSchema.parse({
      values: [],
    });
    expect(parsed.values).toEqual([]);
  });

  it("rejects duplicate custom field ids", () => {
    expect(() =>
      setAttendeeCustomFieldValuesInputSchema.parse({
        values: [
          { customFieldId: FIELD_ID, value: "x" },
          { customFieldId: FIELD_ID, value: "y" },
        ],
      }),
    ).toThrow();
  });

  it("rejects a non-uuid custom field id", () => {
    expect(() =>
      setAttendeeCustomFieldValuesInputSchema.parse({
        values: [{ customFieldId: "nope", value: "x" }],
      }),
    ).toThrow();
  });
});

describe("createAttendeeRemarkInputSchema / updateAttendeeRemarkInputSchema", () => {
  it("trims the note body and enforces 1..4000 chars", () => {
    const parsed = createAttendeeRemarkInputSchema.parse({ body: "  hello  " });
    expect(parsed.body).toBe("hello");
    expect(() =>
      createAttendeeRemarkInputSchema.parse({ body: "   " }),
    ).toThrow();
    expect(() =>
      createAttendeeRemarkInputSchema.parse({ body: "x".repeat(4001) }),
    ).toThrow();
  });

  it("uses the same body rule for updates", () => {
    expect(
      updateAttendeeRemarkInputSchema.parse({
        body: "edited",
        clientOperationId: "66666666-6666-4666-8666-666666666666",
      }),
    ).toEqual({
      body: "edited",
      clientOperationId: "66666666-6666-4666-8666-666666666666",
    });
    expect(() => updateAttendeeRemarkInputSchema.parse({ body: "" })).toThrow();
  });
});

describe("addRelatedAttendeeInputSchema", () => {
  it("accepts a known stable relation-type key (trimmed)", () => {
    const parsed = addRelatedAttendeeInputSchema.parse({
      relatedAttendeeId: ATTENDEE_ID,
      relationType: "  plus_one  ",
    });
    expect(parsed.relatedAttendeeId).toBe(ATTENDEE_ID);
    expect(parsed.relationType).toBe("plus_one");
  });

  it("allows omitting relationType and coerces blank to null", () => {
    expect(
      addRelatedAttendeeInputSchema.parse({ relatedAttendeeId: ATTENDEE_ID })
        .relationType,
    ).toBeUndefined();
    expect(
      addRelatedAttendeeInputSchema.parse({
        relatedAttendeeId: ATTENDEE_ID,
        relationType: "   ",
      }).relationType,
    ).toBeNull();
  });

  it("rejects an unknown / free-text relation type", () => {
    expect(() =>
      addRelatedAttendeeInputSchema.parse({
        relatedAttendeeId: ATTENDEE_ID,
        relationType: "Plus one",
      }),
    ).toThrow();
    expect(() =>
      addRelatedAttendeeInputSchema.parse({
        relatedAttendeeId: ATTENDEE_ID,
        relationType: "best_friend",
      }),
    ).toThrow();
  });

  it("rejects a non-uuid related attendee id", () => {
    expect(() =>
      addRelatedAttendeeInputSchema.parse({ relatedAttendeeId: "nope" }),
    ).toThrow();
  });
});

describe("assignItemInputSchema", () => {
  it("defaults quantity to 1 and allows an optional event date", () => {
    const parsed = assignItemInputSchema.parse({ itemId: ITEM_ID });
    expect(parsed.itemId).toBe(ITEM_ID);
    expect(parsed.quantity).toBe(1);
    expect(parsed.eventDateId).toBeUndefined();
  });

  it("accepts an explicit quantity and event date", () => {
    const parsed = assignItemInputSchema.parse({
      itemId: ITEM_ID,
      eventDateId: EVENT_DATE_ID,
      quantity: 3,
    });
    expect(parsed.quantity).toBe(3);
    expect(parsed.eventDateId).toBe(EVENT_DATE_ID);
  });

  it("rejects a non-positive or non-integer quantity", () => {
    expect(() =>
      assignItemInputSchema.parse({ itemId: ITEM_ID, quantity: 0 }),
    ).toThrow();
    expect(() =>
      assignItemInputSchema.parse({ itemId: ITEM_ID, quantity: -2 }),
    ).toThrow();
    expect(() =>
      assignItemInputSchema.parse({ itemId: ITEM_ID, quantity: 1.5 }),
    ).toThrow();
  });

  it("rejects status or order fields", () => {
    for (const extra of [{ status: "revoked" }, { orderId: ATTENDEE_ID }]) {
      expect(() =>
        assignItemInputSchema.parse({
          itemId: ITEM_ID,
          ...extra,
        } as Record<string, unknown>),
      ).toThrow();
    }
  });
});

describe("normalizeAttendeeCustomFieldValue — required vs optional", () => {
  it("treats null/undefined/blank as empty and clears optional fields", () => {
    for (const value of [null, undefined, "", "   "]) {
      const result = normalizeAttendeeCustomFieldValue({
        type: "text",
        options: [],
        required: false,
        value,
      });
      expect(result).toEqual({ ok: true, value: null });
    }
  });

  it("rejects empty values for required fields with a REQUIRED code", () => {
    const result = normalizeAttendeeCustomFieldValue({
      type: "text",
      options: [],
      required: true,
      value: "",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("REQUIRED");
  });
});

describe("normalizeAttendeeCustomFieldValue — per type", () => {
  it("text / long_text / phone accept strings and trim", () => {
    for (const type of ["text", "long_text", "phone"] as const) {
      const result = normalizeAttendeeCustomFieldValue({
        type,
        options: [],
        required: true,
        value: "  hi  ",
      });
      expect(result).toEqual({ ok: true, value: "hi" });
    }
  });

  it("text rejects non-string values", () => {
    const result = normalizeAttendeeCustomFieldValue({
      type: "text",
      options: [],
      required: false,
      value: 5,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("INVALID_TYPE");
  });

  it("email validates format and lowercases", () => {
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "email",
        options: [],
        required: true,
        value: "  Person@Example.COM ",
      }),
    ).toEqual({ ok: true, value: "person@example.com" });

    const bad = normalizeAttendeeCustomFieldValue({
      type: "email",
      options: [],
      required: true,
      value: "nope",
    });
    expect(bad.ok).toBe(false);
  });

  it("phone trims but keeps formatting characters", () => {
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "phone",
        options: [],
        required: true,
        value: " +31 6 1234 5678 ",
      }),
    ).toEqual({ ok: true, value: "+31 6 1234 5678" });
  });

  it("number requires a finite number and rejects numeric strings", () => {
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "number",
        options: [],
        required: true,
        value: 42,
      }),
    ).toEqual({ ok: true, value: 42 });

    for (const value of ["42", Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = normalizeAttendeeCustomFieldValue({
        type: "number",
        options: [],
        required: true,
        value,
      });
      expect(result.ok).toBe(false);
    }
  });

  it("date requires a real YYYY-MM-DD value", () => {
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "date",
        options: [],
        required: true,
        value: "2026-02-28",
      }),
    ).toEqual({ ok: true, value: "2026-02-28" });

    for (const value of [
      "2026-02-31",
      "2026-13-01",
      "not-a-date",
      "2026/01/01",
    ]) {
      const result = normalizeAttendeeCustomFieldValue({
        type: "date",
        options: [],
        required: true,
        value,
      });
      expect(result.ok).toBe(false);
    }
  });

  it("select requires a value present in the options", () => {
    const opts = options("dinner", "lunch");
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "select",
        options: opts,
        required: true,
        value: "dinner",
      }),
    ).toEqual({ ok: true, value: "dinner" });

    const result = normalizeAttendeeCustomFieldValue({
      type: "select",
      options: opts,
      required: true,
      value: "brunch",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("INVALID_OPTION");
  });

  it("multi_select requires a subset of options and dedupes", () => {
    const opts = options("a", "b", "c");
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "multi_select",
        options: opts,
        required: true,
        value: ["a", "b", "a"],
      }),
    ).toEqual({ ok: true, value: ["a", "b"] });

    const result = normalizeAttendeeCustomFieldValue({
      type: "multi_select",
      options: opts,
      required: true,
      value: ["a", "z"],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("INVALID_OPTION");
  });

  it("multi_select treats an empty array as empty (required => error)", () => {
    const opts = options("a", "b");
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "multi_select",
        options: opts,
        required: false,
        value: [],
      }),
    ).toEqual({ ok: true, value: null });

    const required = normalizeAttendeeCustomFieldValue({
      type: "multi_select",
      options: opts,
      required: true,
      value: [],
    });
    expect(required.ok).toBe(false);
    if (!required.ok) expect(required.code).toBe("REQUIRED");
  });

  it("multi_select rejects non-string array entries", () => {
    const result = normalizeAttendeeCustomFieldValue({
      type: "multi_select",
      options: options("a"),
      required: false,
      value: ["a", 3],
    });
    expect(result.ok).toBe(false);
  });

  it("checkbox requires an explicit boolean and accepts false when required", () => {
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "checkbox",
        options: [],
        required: true,
        value: false,
      }),
    ).toEqual({ ok: true, value: false });

    expect(
      normalizeAttendeeCustomFieldValue({
        type: "checkbox",
        options: [],
        required: true,
        value: true,
      }),
    ).toEqual({ ok: true, value: true });
  });

  it("checkbox rejects non-boolean values", () => {
    for (const value of ["true", 1, "yes"]) {
      const result = normalizeAttendeeCustomFieldValue({
        type: "checkbox",
        options: [],
        required: false,
        value,
      });
      expect(result.ok).toBe(false);
    }
  });

  it("checkbox: missing value clears optional but fails required", () => {
    expect(
      normalizeAttendeeCustomFieldValue({
        type: "checkbox",
        options: [],
        required: false,
        value: null,
      }),
    ).toEqual({ ok: true, value: null });

    const required = normalizeAttendeeCustomFieldValue({
      type: "checkbox",
      options: [],
      required: true,
      value: null,
    });
    expect(required.ok).toBe(false);
    if (!required.ok) expect(required.code).toBe("REQUIRED");
  });
});

describe("formatAttendeeDisplayId", () => {
  it("renders prefix-number", () => {
    expect(formatAttendeeDisplayId("CRW", 42)).toBe("CRW-42");
    expect(formatAttendeeDisplayId("GST", 1)).toBe("GST-1");
  });
});

describe("parseAttendeeDisplayId", () => {
  it("parses a normal display id", () => {
    expect(parseAttendeeDisplayId("CRW-42")).toEqual({
      ok: true,
      prefix: "CRW",
      displayNumber: 42,
    });
  });

  it("splits on the LAST hyphen so hyphenated prefixes still resolve the number", () => {
    expect(parseAttendeeDisplayId("VIP-CREW-19")).toEqual({
      ok: true,
      prefix: "VIP-CREW",
      displayNumber: 19,
    });
  });

  it("trims surrounding whitespace and uppercases the prefix for diagnostics", () => {
    expect(parseAttendeeDisplayId("  crw-7  ")).toEqual({
      ok: true,
      prefix: "CRW",
      displayNumber: 7,
    });
  });

  it("accepts a bare number with no prefix", () => {
    expect(parseAttendeeDisplayId("42")).toEqual({
      ok: true,
      prefix: "",
      displayNumber: 42,
    });
  });

  it("rejects malformed ids", () => {
    for (const value of ["", "   ", "CRW-", "CRW-abc", "-", "CRW--", "CRW- "]) {
      expect(parseAttendeeDisplayId(value).ok).toBe(false);
    }
  });

  it("rejects zero, leading-zero, signed, and non-integer display numbers", () => {
    for (const value of ["CRW-0", "CRW-01", "CRW-+1", "CRW-1.5", "CRW-1e3"]) {
      expect(parseAttendeeDisplayId(value).ok).toBe(false);
    }
  });

  it("splits on the last hyphen, so a trailing -N keeps N as the number", () => {
    // `CRW--1` is prefix `CRW-` + number 1; a true negative can't survive a
    // last-hyphen split because the sign would be the delimiter.
    expect(parseAttendeeDisplayId("CRW--1")).toEqual({
      ok: true,
      prefix: "CRW-",
      displayNumber: 1,
    });
  });

  it("preserves a stale prefix for diagnostics (callers resolve by number only)", () => {
    // An attendee that moved guestlists keeps display_number; an old prefix
    // still parses, and the caller resolves by displayNumber regardless.
    const parsed = parseAttendeeDisplayId("OLD-42");
    expect(parsed).toEqual({ ok: true, prefix: "OLD", displayNumber: 42 });
  });
});
