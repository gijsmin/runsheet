import { describe, expect, it } from "vitest";
import { supportsAttendeePreview } from "./template-preview-support";

describe("supportsAttendeePreview", () => {
  it("enables preview-as-attendee for attendee-context types", () => {
    expect(supportsAttendeePreview("briefing_page")).toBe(true);
    expect(supportsAttendeePreview("attendee_email")).toBe(true);
  });

  it("does not enable it for order-context types (no order rendering yet)", () => {
    expect(supportsAttendeePreview("order_page")).toBe(false);
    expect(supportsAttendeePreview("order_email")).toBe(false);
  });
});
