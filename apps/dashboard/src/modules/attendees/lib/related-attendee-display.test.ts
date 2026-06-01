import { describe, expect, it } from "vitest";
import { formatRelatedAttendeeMetadata } from "@/modules/attendees/lib/related-attendee-display";

describe("formatRelatedAttendeeMetadata", () => {
  it("includes relation labels before guestlist and display id", () => {
    expect(
      formatRelatedAttendeeMetadata({
        relation: "Manager",
        guestlistName: "Crew",
        displayId: "CRW-12",
      }),
    ).toBe("Manager · Crew · CRW-12");
  });

  it("omits the relation segment when no relation label is available", () => {
    expect(
      formatRelatedAttendeeMetadata({
        relation: null,
        guestlistName: "VIP",
        displayId: "VIP-1",
      }),
    ).toBe("VIP · VIP-1");
  });
});
