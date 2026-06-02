import type { Item } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import {
  buildChangedItemScalarPatch,
  eventDateIdsForCreate,
  eventDateIdsForUpdate,
  guestlistIdsForCreate,
  guestlistIdsForUpdate,
  quantityLimitModeForCreate,
} from "./item-mutation-normalization";

const item = {
  name: "Wristband",
  description: null,
  category: "access",
  appliesToMode: "not_date_specific",
  assignmentScope: "attendees",
  quantityLimitMode: "unlimited",
  quantityLimit: null,
  color: null,
  icon: null,
} as Item;

describe("item mutation normalization", () => {
  it("normalizes create date, guestlist and quantity fields", () => {
    expect(
      eventDateIdsForCreate({
        name: "Token",
        category: "access",
        appliesToMode: "not_date_specific",
        eventDateIds: ["date-a"],
      }),
    ).toEqual([]);
    expect(
      eventDateIdsForCreate({
        name: "Token",
        category: "access",
        appliesToMode: "specific_dates",
        eventDateIds: ["date-a"],
      }),
    ).toEqual(["date-a"]);
    expect(
      guestlistIdsForCreate({
        name: "Token",
        category: "access",
        appliesToMode: "not_date_specific",
      }),
    ).toEqual([]);
    expect(
      quantityLimitModeForCreate({
        name: "Token",
        category: "access",
        appliesToMode: "not_date_specific",
        quantityLimit: 12,
      }),
    ).toBe("total");
  });

  it("normalizes update date and guestlist replacement intent", () => {
    expect(eventDateIdsForUpdate({ name: "Renamed" })).toBeUndefined();
    expect(
      eventDateIdsForUpdate({
        appliesToMode: "not_date_specific",
        eventDateIds: ["date-a"],
      }),
    ).toEqual([]);
    expect(
      eventDateIdsForUpdate({
        appliesToMode: "specific_dates",
        eventDateIds: ["date-a"],
      }),
    ).toEqual(["date-a"]);
    expect(guestlistIdsForUpdate({ name: "Renamed" })).toBeUndefined();
    expect(guestlistIdsForUpdate({ guestlistIds: [] })).toEqual([]);
  });

  it("builds scalar patches only for changed supplied fields", () => {
    expect(
      buildChangedItemScalarPatch(item, {
        name: "Wristband",
        description: "Backstage only",
        quantityLimitMode: "total",
        quantityLimit: 50,
      }),
    ).toEqual({
      description: "Backstage only",
      quantityLimitMode: "total",
      quantityLimit: 50,
    });
  });
});
