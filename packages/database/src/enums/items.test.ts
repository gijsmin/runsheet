import { describe, expect, it } from "vitest";
import {
  itemAppliesToModeValues,
  itemAssignmentScopeValues,
  itemCategoryValues,
  itemQuantityLimitModeValues,
  itemStatusValues,
} from "./index";

describe("item enum values", () => {
  it("exports the persisted item category values", () => {
    expect(itemCategoryValues).toEqual([
      "access",
      "voucher",
      "logistics",
      "equipment",
      "merch",
      "other",
    ]);
  });

  it("exports the persisted item assignment scope values", () => {
    expect(itemAssignmentScopeValues).toEqual([
      "attendees",
      "orders",
      "attendees_and_orders",
      "operational",
    ]);
  });

  it("exports the persisted item date-scope mode values", () => {
    expect(itemAppliesToModeValues).toEqual([
      "specific_dates",
      "not_date_specific",
    ]);
  });

  it("exports the persisted item quantity limit mode values", () => {
    expect(itemQuantityLimitModeValues).toEqual([
      "unlimited",
      "total",
      "per_date",
    ]);
  });

  it("exports the persisted item status values", () => {
    expect(itemStatusValues).toEqual(["active", "archived"]);
  });
});
