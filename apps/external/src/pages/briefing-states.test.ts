import { describe, expect, it } from "vitest";
import { briefingErrorVariant } from "./briefing-states";

describe("briefingErrorVariant", () => {
  it("maps no_template to the friendlier not_published variant", () => {
    expect(briefingErrorVariant("no_template")).toBe("not_published");
  });

  it("maps rate_limited (HTTP 429) to the rate_limited variant", () => {
    expect(briefingErrorVariant("rate_limited")).toBe("rate_limited");
  });

  it("maps unavailable to the unavailable variant", () => {
    expect(briefingErrorVariant("unavailable")).toBe("unavailable");
  });
});
