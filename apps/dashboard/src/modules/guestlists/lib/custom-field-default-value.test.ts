import { describe, expect, it } from "vitest";
import {
  formatMultiSelectDefaultValue,
  getDefaultValueOptionLabels,
  parseMultiSelectDefaultLabels,
} from "@/modules/guestlists/lib/custom-field-default-value";

describe("getDefaultValueOptionLabels", () => {
  it("returns trimmed unique labels while skipping blank options", () => {
    expect(
      getDefaultValueOptionLabels([
        { id: "opt_1", label: " Wine ", value: "wine" },
        { id: "opt_2", label: "   ", value: "blank" },
        { id: "opt_3", label: "Beer", value: "beer" },
        { id: "opt_4", label: "Wine", value: "wine_2" },
      ]),
    ).toEqual(["Wine", "Beer"]);
  });
});

describe("parseMultiSelectDefaultLabels", () => {
  it("splits comma-separated defaults into visible labels", () => {
    expect(parseMultiSelectDefaultLabels(" Wine, , Beer , ")).toEqual(
      new Set(["Wine", "Beer"]),
    );
  });
});

describe("formatMultiSelectDefaultValue", () => {
  it("serializes selected labels in option order and omits unknown labels", () => {
    expect(
      formatMultiSelectDefaultValue({
        optionLabels: ["Wine", "Beer", "Water"],
        selectedLabels: new Set(["Water", "Wine", "Champagne"]),
      }),
    ).toBe("Wine, Water");
  });
});
