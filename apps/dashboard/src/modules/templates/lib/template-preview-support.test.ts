import { describe, expect, it } from "vitest";
import {
  supportsAttendeeEmailSend,
  supportsAttendeePreview,
  supportsOrderPreview,
} from "./template-preview-support";

describe("supportsAttendeePreview", () => {
  it("enables preview-as-attendee for attendee-context types", () => {
    expect(supportsAttendeePreview("briefing_page")).toBe(true);
    expect(supportsAttendeePreview("attendee_email")).toBe(true);
  });

  it("does not enable it for order-context types", () => {
    expect(supportsAttendeePreview("order_page")).toBe(false);
    expect(supportsAttendeePreview("order_email")).toBe(false);
  });
});

describe("supportsOrderPreview", () => {
  it("enables preview-as-order for order pages only (spec 0032)", () => {
    expect(supportsOrderPreview("order_page")).toBe(true);
    expect(supportsOrderPreview("order_email")).toBe(false);
    expect(supportsOrderPreview("briefing_page")).toBe(false);
    expect(supportsOrderPreview("attendee_email")).toBe(false);
  });
});

describe("supportsAttendeeEmailSend", () => {
  it("enables sending only for attendee_email", () => {
    expect(supportsAttendeeEmailSend("attendee_email")).toBe(true);
  });

  it("does not enable sending for other types", () => {
    expect(supportsAttendeeEmailSend("briefing_page")).toBe(false);
    expect(supportsAttendeeEmailSend("order_email")).toBe(false);
    expect(supportsAttendeeEmailSend("order_page")).toBe(false);
  });
});
