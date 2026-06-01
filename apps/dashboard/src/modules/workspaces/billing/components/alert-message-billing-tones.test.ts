import { getAlertMessageToneClasses } from "@runsheet/ui/components/feedback/alert-message";
import { describe, expect, it } from "vitest";

describe("alert message billing tones", () => {
  it("keeps reusable billing tone classes on the shared alert primitive", () => {
    expect(getAlertMessageToneClasses("warning")).toContain(
      "bg-status-yellow-soft",
    );
    expect(getAlertMessageToneClasses("info")).toContain("bg-brand-soft");
    expect(getAlertMessageToneClasses("error")).toContain("bg-status-red-soft");
    expect(getAlertMessageToneClasses("neutral")).toContain("bg-surface-2");
  });
});
