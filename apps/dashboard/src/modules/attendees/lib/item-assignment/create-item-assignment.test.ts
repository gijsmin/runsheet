import { describe, expect, it } from "vitest";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  quantitiesToAssignInputs,
  stagedQuantitySource,
} from "./create-item-assignment";
import {
  buildItemAssignmentTable,
  cellKey,
  DEFAULT_COLUMN_KEY,
  QUANTITY_COLUMN_KEY,
} from "./item-assignment-table";

const date = (
  id: string,
  weekday: string,
  dayLabel: string,
): EventDateOption => ({
  id,
  label: `${weekday} ${dayLabel}`,
  weekday,
  dayLabel,
});

const SAT = date("ed_sat", "SAT", "20 Jun");
const SUN = date("ed_sun", "SUN", "21 Jun");
const EVENT_DATES = [SAT, SUN];

const eventItem = (
  id: string,
  name: string,
  category: string,
): AssignableItemOption => ({
  id,
  name,
  category,
  icon: null,
  color: null,
  supportsDates: false,
  dates: [],
});

const dateItem = (
  id: string,
  name: string,
  category: string,
  dates: EventDateOption[],
): AssignableItemOption => ({
  id,
  name,
  category,
  icon: null,
  color: null,
  supportsDates: true,
  dates,
});

const qty = (entries: Array<[string, string, number]>): Map<string, number> =>
  new Map(entries.map(([itemId, col, n]) => [cellKey(itemId, col), n]));

const table = (
  items: AssignableItemOption[],
  selectedDateIds: string[],
  quantities: Map<string, number>,
) =>
  buildItemAssignmentTable({
    items,
    selectedDateIds,
    eventDateOptions: EVENT_DATES,
    source: stagedQuantitySource(quantities),
  });

describe("quantitiesToAssignInputs", () => {
  it("emits EVENT cells without an eventDateId and date cells with one", () => {
    const inputs = quantitiesToAssignInputs(
      table(
        [
          eventItem("vip", "VIP", "Credential"),
          dateItem("band", "Wristband", "Access", [SAT]),
        ],
        ["ed_sat"],
        qty([
          ["vip", DEFAULT_COLUMN_KEY, 1],
          ["band", "ed_sat", 2],
        ]),
      ),
    );
    expect(inputs).toEqual([
      { itemId: "vip", quantity: 1, approvalIntent: "PENDING_REVIEW" },
      {
        itemId: "band",
        eventDateId: "ed_sat",
        quantity: 2,
        approvalIntent: "PENDING_REVIEW",
      },
    ]);
  });

  it("never submits quantities for unselected/removed dates", () => {
    const inputs = quantitiesToAssignInputs(
      table(
        [dateItem("band", "Wristband", "Access", [SAT, SUN])],
        ["ed_sat"], // Sun deselected, but a stale Sun qty remains in the map
        qty([
          ["band", "ed_sat", 2],
          ["band", "ed_sun", 9],
        ]),
      ),
    );
    expect(inputs).toEqual([
      {
        itemId: "band",
        eventDateId: "ed_sat",
        quantity: 2,
        approvalIntent: "PENDING_REVIEW",
      },
    ]);
  });

  it("never submits quantities for unavailable cells or zero/non-integer qty", () => {
    const inputs = quantitiesToAssignInputs(
      table(
        [dateItem("band", "Wristband", "Access", [SAT])],
        ["ed_sat", "ed_sun"],
        qty([
          ["band", DEFAULT_COLUMN_KEY, 4], // unavailable (date-specific item)
          ["band", "ed_sun", 3], // unavailable (item not on Sun)
          ["band", "ed_sat", 0], // zero
        ]),
      ),
    );
    expect(inputs).toEqual([]);
  });
});

describe("quantitiesToAssignInputs — single-date quantity column", () => {
  it("event-level → no eventDateId; date-specific → the single date id", () => {
    const inputs = quantitiesToAssignInputs(
      buildItemAssignmentTable({
        items: [
          eventItem("vip", "VIP", "Credential"),
          dateItem("band", "Wristband", "Access", [SAT]),
        ],
        selectedDateIds: ["ed_sat"],
        eventDateOptions: [SAT], // single-date event
        source: stagedQuantitySource(
          qty([
            ["vip", DEFAULT_COLUMN_KEY, 1],
            ["band", "ed_sat", 2],
          ]),
        ),
      }),
    );
    expect(inputs).toEqual([
      { itemId: "vip", quantity: 1, approvalIntent: "PENDING_REVIEW" },
      {
        itemId: "band",
        eventDateId: "ed_sat",
        quantity: 2,
        approvalIntent: "PENDING_REVIEW",
      },
    ]);
  });

  it("never emits QUANTITY_COLUMN_KEY as an eventDateId", () => {
    const inputs = quantitiesToAssignInputs(
      buildItemAssignmentTable({
        items: [eventItem("vip", "VIP", "Credential")],
        selectedDateIds: [],
        eventDateOptions: [SAT], // single-date event
        source: stagedQuantitySource(qty([["vip", DEFAULT_COLUMN_KEY, 1]])),
      }),
    );
    expect(
      inputs.every((input) => input.eventDateId !== QUANTITY_COLUMN_KEY),
    ).toBe(true);
    expect(inputs).toEqual([
      { itemId: "vip", quantity: 1, approvalIntent: "PENDING_REVIEW" },
    ]);
  });
});
