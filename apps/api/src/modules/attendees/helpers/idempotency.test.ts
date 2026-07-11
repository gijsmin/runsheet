import { describe, expect, it } from "vitest";
import { canonicalJson, hashOperationPayload } from "./idempotency";

describe("canonicalJson", () => {
  it("serializes equal objects identically regardless of key order", () => {
    const a = { name: "Ada", email: null, eventDateIds: ["d1", "d2"] };
    const b = { eventDateIds: ["d1", "d2"], name: "Ada", email: null };
    expect(canonicalJson(a)).toBe(canonicalJson(b));
    expect(canonicalJson(a)).toBe(
      '{"email":null,"eventDateIds":["d1","d2"],"name":"Ada"}',
    );
  });

  it("sorts keys recursively inside nested objects and arrays", () => {
    const a = { input: { values: [{ b: 2, a: 1 }], name: "x" } };
    const b = { input: { name: "x", values: [{ a: 1, b: 2 }] } };
    expect(canonicalJson(a)).toBe(canonicalJson(b));
    expect(canonicalJson(a)).toBe(
      '{"input":{"name":"x","values":[{"a":1,"b":2}]}}',
    );
  });

  it("preserves array order (arrays are order-significant)", () => {
    expect(canonicalJson({ ids: ["a", "b"] })).not.toBe(
      canonicalJson({ ids: ["b", "a"] }),
    );
  });

  it("follows JSON.stringify semantics for undefined values", () => {
    // Undefined object values are dropped; undefined array entries become null.
    expect(canonicalJson({ a: 1, gone: undefined })).toBe('{"a":1}');
    expect(canonicalJson([1, undefined, 2])).toBe("[1,null,2]");
    expect(canonicalJson({ a: undefined })).toBe(canonicalJson({}));
  });

  it("serializes primitives as JSON literals", () => {
    expect(canonicalJson(null)).toBe("null");
    expect(canonicalJson('a "quoted" string')).toBe(
      JSON.stringify('a "quoted" string'),
    );
    expect(canonicalJson(42)).toBe("42");
    expect(canonicalJson(true)).toBe("true");
  });

  it("rejects a top-level value JSON would drop", () => {
    expect(() => canonicalJson(undefined)).toThrowError(
      "Cannot canonicalize a non-JSON value",
    );
  });
});

describe("hashOperationPayload", () => {
  const payload = {
    attendeeId: "att-1",
    input: {
      name: "Ada",
      customFieldValues: [{ customFieldId: "f1", value: "B" }],
    },
  };

  it("is stable for equal payloads regardless of key order", () => {
    const reordered = {
      input: {
        customFieldValues: [{ value: "B", customFieldId: "f1" }],
        name: "Ada",
      },
      attendeeId: "att-1",
    };
    expect(hashOperationPayload("updateAttendee", payload)).toBe(
      hashOperationPayload("updateAttendee", reordered),
    );
    expect(hashOperationPayload("updateAttendee", payload)).toMatch(
      /^[0-9a-f]{64}$/,
    );
  });

  it("differs for different payloads", () => {
    expect(hashOperationPayload("updateAttendee", payload)).not.toBe(
      hashOperationPayload("updateAttendee", {
        ...payload,
        attendeeId: "att-2",
      }),
    );
  });

  it("differs across operation types for an identical payload shape", () => {
    expect(hashOperationPayload("checkInAttendee", payload)).not.toBe(
      hashOperationPayload("updateAttendee", payload),
    );
  });
});
