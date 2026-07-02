import { describe, expect, it } from "vitest";
import {
  decodeEventsCursor,
  encodeEventsCursor,
} from "@/modules/events/helpers/cursor";

describe("events cursor", () => {
  it("round-trips a DATE cursor", () => {
    const payload = { f: "DATE" as const, v: 1700000000000, i: "abc-123" };
    const cursor = encodeEventsCursor(payload);
    expect(decodeEventsCursor(cursor, "DATE")).toEqual(payload);
  });

  it("round-trips an UPDATED cursor", () => {
    const payload = { f: "UPDATED" as const, v: 1800000000000, i: "xyz" };
    const cursor = encodeEventsCursor(payload);
    expect(decodeEventsCursor(cursor, "UPDATED")).toEqual(payload);
  });

  it("rejects a cursor whose sort field disagrees with the request", () => {
    const cursor = encodeEventsCursor({
      f: "DATE",
      v: 1700000000000,
      i: "abc",
    });
    expect(decodeEventsCursor(cursor, "UPDATED")).toBeNull();
  });

  it("rejects a tampered or malformed cursor", () => {
    expect(decodeEventsCursor("not-valid-base64", "DATE")).toBeNull();
    expect(
      decodeEventsCursor(Buffer.from("not json").toString("base64url"), "DATE"),
    ).toBeNull();
    expect(
      decodeEventsCursor(
        Buffer.from(JSON.stringify({ f: "DATE" })).toString("base64url"),
        "DATE",
      ),
    ).toBeNull();
    expect(
      decodeEventsCursor(
        Buffer.from('{"f":"DATE","v":1e999,"i":"abc"}').toString("base64url"),
        "DATE",
      ),
    ).toBeNull();
  });
});
