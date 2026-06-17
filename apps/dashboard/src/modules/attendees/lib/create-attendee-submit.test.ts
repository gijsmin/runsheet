import { describe, expect, it } from "vitest";
import {
  buildCreateAttendeeFollowUps,
  buildCreateAttendeeInput,
} from "./create-attendee-submit";
import { stagedQuantitySource } from "./item-assignment/create-item-assignment";
import { buildItemAssignmentTable } from "./item-assignment/item-assignment-table";

const emptyTable = () =>
  buildItemAssignmentTable({
    items: [],
    selectedDateIds: [],
    eventDateOptions: [],
    source: stagedQuantitySource(new Map()),
  });

const relation = (tempId: string, relationType: "plus_one" | null) => ({
  tempId,
  relatedAttendeeId: `att-${tempId}`,
  name: tempId,
  displayId: tempId,
  relationType,
});

describe("buildCreateAttendeeInput", () => {
  it("merges identity + custom fields with a copied attending-dates list", () => {
    const eventDateIds = ["d1", "d2"];
    const input = buildCreateAttendeeInput(
      { name: "Ada", email: "ada@example.com", guestlistId: "g1" },
      [],
      eventDateIds,
    );
    expect(input.guestlistId).toBe("g1");
    expect(input.name).toBe("Ada");
    expect(input.eventDateIds).toEqual(["d1", "d2"]);
    // Copied, not aliased — later mutation of the source must not leak in.
    expect(input.eventDateIds).not.toBe(eventDateIds);
  });
});

describe("buildCreateAttendeeFollowUps", () => {
  it("maps each staged relation to its mutation input", () => {
    const { relationInputs } = buildCreateAttendeeFollowUps({
      table: emptyTable(),
      relations: [relation("a", "plus_one"), relation("b", null)],
      note: "",
    });
    expect(relationInputs).toEqual([
      { relatedAttendeeId: "att-a", relationType: "plus_one" },
      { relatedAttendeeId: "att-b" },
    ]);
  });

  it("omits the remark for a blank or whitespace-only note", () => {
    expect(
      buildCreateAttendeeFollowUps({
        table: emptyTable(),
        relations: [],
        note: "   ",
      }).remarkInput,
    ).toBeNull();
  });

  it("trims the note body into the remark input", () => {
    expect(
      buildCreateAttendeeFollowUps({
        table: emptyTable(),
        relations: [],
        note: "  needs a wristband  ",
      }).remarkInput,
    ).toEqual({ body: "needs a wristband" });
  });

  it("derives no assign inputs from an empty matrix", () => {
    expect(
      buildCreateAttendeeFollowUps({
        table: emptyTable(),
        relations: [],
        note: "",
      }).assignInputs,
    ).toEqual([]);
  });
});
