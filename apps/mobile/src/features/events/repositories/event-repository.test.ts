import { describe, expect, it } from "vitest";
import { parsePermissions } from "./event-repository";

describe("parsePermissions", () => {
  it("accepts string arrays and rejects malformed or wrong-shaped JSON", () => {
    expect(parsePermissions('["attendee.view"]')).toEqual(["attendee.view"]);
    expect(parsePermissions('{"permission":"attendee.view"}')).toEqual([]);
    expect(parsePermissions("not-json")).toEqual([]);
  });
});
