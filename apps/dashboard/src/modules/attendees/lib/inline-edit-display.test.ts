import { describe, expect, it } from "vitest";
import { getInlineReadDisplay } from "@/modules/attendees/lib/inline-edit-display";

describe("getInlineReadDisplay", () => {
  it("uses the stored display text when it contains visible characters", () => {
    expect(
      getInlineReadDisplay({
        display: "Ada Lovelace",
        placeholder: "No name",
      }),
    ).toEqual({ text: "Ada Lovelace", isPlaceholder: false });
  });

  it("uses the placeholder for blank display text", () => {
    expect(
      getInlineReadDisplay({
        display: "   ",
        placeholder: "No email",
      }),
    ).toEqual({ text: "No email", isPlaceholder: true });
  });
});
