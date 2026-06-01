import { describe, expect, it } from "vitest";
import { readInviteTokenFromNext } from "@/modules/invite/lib/next-token";

describe("readInviteTokenFromNext", () => {
  it("reads and decodes invite tokens from safe next paths", () => {
    expect(readInviteTokenFromNext("/invite/abc")).toBe("abc");
    expect(readInviteTokenFromNext("/invite/a%20b?source=mail")).toBe("a b");
  });

  it("returns null for non-invite or malformed next paths", () => {
    expect(readInviteTokenFromNext(null)).toBeNull();
    expect(readInviteTokenFromNext("/login")).toBeNull();
    expect(readInviteTokenFromNext("/invite/")).toBeNull();
    expect(readInviteTokenFromNext("/invite/%E0%A4%A")).toBeNull();
  });
});
