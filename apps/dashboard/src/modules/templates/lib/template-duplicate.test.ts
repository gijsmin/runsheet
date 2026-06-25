import { describe, expect, it } from "vitest";
import type { TemplateRecord } from "../api/use-template-mutations";
import { buildDuplicateInput, buildDuplicateName } from "./template-duplicate";

describe("buildDuplicateName", () => {
  it("appends (copy) when the name is free", () => {
    expect(buildDuplicateName(["Arrival"], "Arrival")).toBe("Arrival (copy)");
  });

  it("bumps the counter on a case-insensitive collision", () => {
    expect(buildDuplicateName(["Arrival", "arrival (copy)"], "Arrival")).toBe(
      "Arrival (copy 2)",
    );
    expect(
      buildDuplicateName(["Arrival (copy)", "Arrival (copy 2)"], "Arrival"),
    ).toBe("Arrival (copy 3)");
  });
});

describe("buildDuplicateInput", () => {
  const source = {
    type: "BRIEFING_PAGE",
    description: "Arrival details",
    content: { type: "doc", version: 1, content: [] },
    styleConfiguration: { accentColor: "#000000" },
  } as unknown as TemplateRecord;

  it("copies type, content, description and style under the new name", () => {
    expect(buildDuplicateInput(source, "Arrival (copy)")).toEqual({
      name: "Arrival (copy)",
      type: "BRIEFING_PAGE",
      content: { type: "doc", version: 1, content: [] },
      description: "Arrival details",
      styleConfiguration: { accentColor: "#000000" },
    });
  });

  it("omits optional fields when the source has none", () => {
    const bare = {
      type: "ORDER_EMAIL",
      description: null,
      content: { type: "doc", version: 1, content: [] },
      styleConfiguration: null,
    } as unknown as TemplateRecord;
    expect(buildDuplicateInput(bare, "Order (copy)")).toEqual({
      name: "Order (copy)",
      type: "ORDER_EMAIL",
      content: { type: "doc", version: 1, content: [] },
    });
  });
});
