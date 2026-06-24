import type { ConditionCatalogData } from "../registries/template-condition-catalog";

/**
 * Deterministic event metadata shared by the template-editor stories so the
 * condition catalog renders without a network. The ids/names are stable so
 * stories can reference them in conditions (e.g. item `1111…` is "Parking
 * pass", guestlist `aaaa…` is "Artists"). Stories derive their own
 * `customFields` state — e.g. the no-custom-fields variant below.
 */
export const MOCK_CONDITION_DATA: ConditionCatalogData = {
  items: [
    { id: "11111111-1111-4111-8111-111111111111", name: "Parking pass" },
    { id: "22222222-2222-4222-8222-222222222222", name: "Backstage wristband" },
    { id: "33333333-3333-4333-8333-333333333333", name: "Artist wristband" },
  ],
  itemCategories: [
    { value: "ACCESS", label: "Access" },
    { value: "VOUCHER", label: "Voucher" },
  ],
  guestlists: [
    { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Artists" },
    { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Crew" },
  ],
  // One custom field per type family so the `attendee.customField` source can be
  // exercised: SELECT options, CHECKBOX (Checked/Unchecked), MULTI_SELECT
  // (`includes`), and free-text TEXT.
  customFields: [
    {
      id: "cf-meal",
      label: "Meal preference",
      type: "SELECT",
      options: [
        { value: "vegetarian", label: "Vegetarian" },
        { value: "meat", label: "Meat" },
      ],
    },
    { id: "cf-vip", label: "VIP guest", type: "CHECKBOX", options: [] },
    {
      id: "cf-shirt",
      label: "T-shirt size",
      type: "MULTI_SELECT",
      options: [
        { value: "s", label: "Small" },
        { value: "l", label: "Large" },
      ],
    },
    { id: "cf-notes", label: "Dietary notes", type: "TEXT", options: [] },
  ],
};

/** The same metadata for an event that has defined no guestlist custom fields —
 *  the `attendee.customField` source stays empty. */
export const MOCK_CONDITION_DATA_NO_CUSTOM_FIELDS: ConditionCatalogData = {
  ...MOCK_CONDITION_DATA,
  customFields: [],
};
