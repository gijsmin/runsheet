import { describe, expect, it } from "vitest";
import {
  buildAttendeeHeaderSubtitleSegments,
  buildHeaderEmailPresentation,
  buildHeaderItemPillStyle,
} from "@/modules/attendees/lib/attendee-detail-header-model";

describe("buildAttendeeHeaderSubtitleSegments", () => {
  it("includes guestlist, optional subtitle detail, and display id in order", () => {
    expect(
      buildAttendeeHeaderSubtitleSegments({
        guestlistName: "VIP",
        subtitleDetail: "Producer",
        displayId: "VIP-104",
      }),
    ).toEqual(["VIP", "Producer", "VIP-104"]);
  });

  it("omits blank subtitle details", () => {
    expect(
      buildAttendeeHeaderSubtitleSegments({
        guestlistName: "VIP",
        subtitleDetail: "  ",
        displayId: "VIP-104",
      }),
    ).toEqual(["VIP", "VIP-104"]);
  });
});

describe("buildHeaderEmailPresentation", () => {
  it("renders no read-only line when the attendee has no email", () => {
    expect(
      buildHeaderEmailPresentation({
        email: null,
        canEdit: false,
        placeholder: "Add email",
      }),
    ).toEqual({ kind: "hidden" });
  });

  it("uses the placeholder for editable empty email values", () => {
    expect(
      buildHeaderEmailPresentation({
        email: null,
        canEdit: true,
        placeholder: "Add email",
      }),
    ).toEqual({
      kind: "editable",
      label: "Add email",
      muted: true,
    });
  });
});

describe("buildHeaderItemPillStyle", () => {
  it("uses item color when present and falls back to brand", () => {
    expect(buildHeaderItemPillStyle("#7257ff")).toEqual({
      backgroundColor: "color-mix(in oklab, #7257ff 12%, transparent)",
      borderColor: "color-mix(in oklab, #7257ff 22%, transparent)",
      color: "color-mix(in oklab, #7257ff 62%, var(--foreground))",
    });
    expect(buildHeaderItemPillStyle(null).backgroundColor).toBe(
      "color-mix(in oklab, var(--brand) 12%, transparent)",
    );
  });
});
