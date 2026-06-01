import { describe, expect, it } from "vitest";
import { getCreateEventReadiness } from "./create-event-readiness";
import {
  buildCreateEventFormState,
  buildDateRow,
  buildGuestlistRow,
  buildItemRow,
} from "./test-builders";

describe("getCreateEventReadiness", () => {
  it("classifies the required create states", () => {
    expect(getCreateEventReadiness(buildCreateEventFormState())).toBe("empty");
    expect(
      getCreateEventReadiness(buildCreateEventFormState({ name: "Event" })),
    ).toBe("basics");
    expect(
      getCreateEventReadiness(
        buildCreateEventFormState({
          name: "Event",
          dates: [buildDateRow({ endsAt: new Date("2026-06-01T09:00:00Z") })],
        }),
      ),
    ).toBe("validation");
    expect(
      getCreateEventReadiness(
        buildCreateEventFormState({
          name: "Event",
          dates: [buildDateRow()],
        }),
      ),
    ).toBe("dates");
    expect(
      getCreateEventReadiness(
        buildCreateEventFormState({
          name: "Event",
          dates: [buildDateRow()],
          guestlists: [buildGuestlistRow()],
        }),
      ),
    ).toBe("ready");
    expect(
      getCreateEventReadiness(
        buildCreateEventFormState({
          name: "Event",
          dates: [buildDateRow()],
          guestlists: [buildGuestlistRow()],
          items: [buildItemRow()],
        }),
      ),
    ).toBe("items");
  });
});
