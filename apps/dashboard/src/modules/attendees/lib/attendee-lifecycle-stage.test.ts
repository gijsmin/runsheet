import { translate } from "@runsheet/i18n";
import { describe, expect, it } from "vitest";
import {
  type AttendeeLifecycleStage,
  lifecycleStageLabelKey,
  lifecycleStageTone,
} from "./attendee-lifecycle-stage";

const STAGES: readonly AttendeeLifecycleStage[] = [
  "PENDING",
  "APPROVED",
  "DECLINED",
  "ISSUED",
  "CHECKED_IN",
];

describe("attendee lifecycle stage mapping", () => {
  it("maps each stage to its presentational tone", () => {
    expect(lifecycleStageTone("PENDING")).toBe("pending");
    expect(lifecycleStageTone("APPROVED")).toBe("approved");
    expect(lifecycleStageTone("DECLINED")).toBe("declined");
    expect(lifecycleStageTone("ISSUED")).toBe("issued");
    expect(lifecycleStageTone("CHECKED_IN")).toBe("checked-in");
  });

  it("resolves a real translation for every stage label", () => {
    for (const stage of STAGES) {
      const key = lifecycleStageLabelKey(stage);
      expect(translate(key)).not.toBe(key);
    }
  });
});
