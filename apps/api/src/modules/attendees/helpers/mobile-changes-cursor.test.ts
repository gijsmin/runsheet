import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import {
  encodeMobileEventChangesCursor,
  parseMobileEventChangesCursor,
} from "./mobile-changes-cursor";

const CURSOR = {
  updatedAtIso: "2026-05-15T12:00:00.000123Z",
  id: "ad5f8e2c-7b19-4ecb-9f2e-2d7c41b8a6f3",
};

describe("mobile event changes cursor", () => {
  it("roundtrips encode -> parse losslessly (µs precision preserved)", () => {
    const encoded = encodeMobileEventChangesCursor(CURSOR);
    expect(parseMobileEventChangesCursor(encoded)).toEqual(CURSOR);
  });

  it("returns null for an absent cursor", () => {
    expect(parseMobileEventChangesCursor(null)).toBeNull();
    expect(parseMobileEventChangesCursor(undefined)).toBeNull();
    expect(parseMobileEventChangesCursor("")).toBeNull();
  });

  it.each([
    ["not base64 json", "%%%"],
    ["json but not an object", btoa('"hi"')],
    [
      "missing id",
      Buffer.from(JSON.stringify({ u: CURSOR.updatedAtIso })).toString(
        "base64url",
      ),
    ],
    [
      "missing timestamp",
      Buffer.from(JSON.stringify({ id: CURSOR.id })).toString("base64url"),
    ],
    [
      "non-parsing timestamp",
      Buffer.from(JSON.stringify({ u: "garbage", id: CURSOR.id })).toString(
        "base64url",
      ),
    ],
    [
      "non-uuid id",
      Buffer.from(
        JSON.stringify({ u: CURSOR.updatedAtIso, id: "1; DROP TABLE" }),
      ).toString("base64url"),
    ],
  ])("rejects a malformed cursor (%s) with INVALID_INPUT", (_label, raw) => {
    let caught: unknown;
    try {
      parseMobileEventChangesCursor(raw);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as ApiError).code).toBe("INVALID_INPUT");
  });
});
