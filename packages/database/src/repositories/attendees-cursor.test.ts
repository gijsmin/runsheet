import { describe, expect, it } from "vitest";
import {
  type AttendeesConnectionCursor,
  decodeAttendeesCursor,
  encodeAttendeesCursor,
} from "./attendees.repo";

/**
 * Pure unit coverage for the grouped-listing keyset cursor. The deterministic
 * pagination behavior itself is proven in the connection integration test; this
 * file proves the encode/decode contract in isolation: a lossless round-trip of
 * the `(statusOrder, displayNumber, id)` tuple and rejection of malformed input.
 */
describe("encode/decodeAttendeesCursor", () => {
  it("round-trips the full sort tuple", () => {
    const cursor: AttendeesConnectionCursor = {
      statusOrder: 1,
      displayNumber: 42,
      id: "11111111-2222-3333-4444-555555555555",
    };
    expect(decodeAttendeesCursor(encodeAttendeesCursor(cursor))).toEqual(
      cursor,
    );
  });

  it("round-trips a zero status order and a high display number", () => {
    const cursor: AttendeesConnectionCursor = {
      statusOrder: 0,
      displayNumber: 999_999,
      id: "abc",
    };
    expect(decodeAttendeesCursor(encodeAttendeesCursor(cursor))).toEqual(
      cursor,
    );
  });

  it("produces an opaque url-safe string (no padding, no +/ characters)", () => {
    const encoded = encodeAttendeesCursor({
      statusOrder: 2,
      displayNumber: 7,
      id: "id-7",
    });
    expect(encoded).not.toMatch(/[+/=]/);
  });

  it("returns null for non-base64 garbage", () => {
    expect(decodeAttendeesCursor("not a cursor!!")).toBeNull();
  });

  it("returns null when a field is missing or the wrong type", () => {
    const missingId = Buffer.from(
      JSON.stringify({ s: 1, d: 2 }),
      "utf8",
    ).toString("base64url");
    const nonIntegerOrder = Buffer.from(
      JSON.stringify({ s: 1.5, d: 2, i: "x" }),
      "utf8",
    ).toString("base64url");
    const emptyId = Buffer.from(
      JSON.stringify({ s: 1, d: 2, i: "" }),
      "utf8",
    ).toString("base64url");
    const stringNumber = Buffer.from(
      JSON.stringify({ s: "1", d: 2, i: "x" }),
      "utf8",
    ).toString("base64url");

    expect(decodeAttendeesCursor(missingId)).toBeNull();
    expect(decodeAttendeesCursor(nonIntegerOrder)).toBeNull();
    expect(decodeAttendeesCursor(emptyId)).toBeNull();
    expect(decodeAttendeesCursor(stringNumber)).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(decodeAttendeesCursor("")).toBeNull();
  });
});
