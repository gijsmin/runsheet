import { describe, expect, it } from "vitest";
import { sqlStringList } from "./sql-literals";

describe("sqlStringList", () => {
  it("formats trusted enum values as SQL string literals", () => {
    expect(sqlStringList(["pending", "failed"])).toBe("'pending', 'failed'");
  });

  it("escapes single quotes in values defensively", () => {
    expect(sqlStringList(["owner's_choice"])).toBe("'owner''s_choice'");
  });
});
