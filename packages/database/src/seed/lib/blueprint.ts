import type { Faker } from "@faker-js/faker";
import type {
  CustomFieldType,
  ItemAssignmentScope,
  ItemCategory,
} from "../../index";

/** One event date (a build-up window, a show day, a build-off window, …). */
export type DateBlueprint = {
  ref: string;
  name: string;
  isShowDay: boolean;
  startsAt: Date;
  endsAt: Date;
};

export type ItemLimit =
  | { mode: "unlimited" }
  | { mode: "total"; total: number }
  | { mode: "per_date"; perDate: number };

export type ItemBlueprint = {
  name: string;
  category: ItemCategory;
  assignmentScope: ItemAssignmentScope;
  /**
   * Which event dates the item is valid on:
   * - "none": not date-specific (no item_dates; assigned with eventDateId null)
   * - "all": every event date
   * - string[]: specific date refs
   */
  dates: "none" | "all" | readonly string[];
  /** Guestlist refs the item targets; [] => all guestlists (no item_guestlists rows). */
  guestlistRefs: readonly string[];
  limit: ItemLimit;
  status?: "active" | "archived";
  color?: string;
  icon?: string;
  description?: string;
};

export type CustomFieldValue = string | number | boolean | string[] | null;

export type CustomFieldBlueprint = {
  key: string;
  label: string;
  type: CustomFieldType;
  required?: boolean;
  sticky?: boolean;
  portalEditable?: boolean;
  description?: string | null;
  /** select / multi_select option values (also shown as labels in the seed). */
  options?: readonly string[];
  /** Generates a value for an attendee; omit for fields that stay empty. */
  fill?: (faker: Faker) => CustomFieldValue;
  /** Probability (0..1) a non-required field is filled. Default 0.8; required fields always fill. */
  fillRate?: number;
};

export type GuestlistBlueprint = {
  ref: string;
  name: string;
  codePrefix: string;
  color: string;
  attendeeCount: number;
  /** Item names whose attendees in this guestlist receive (subject to date/scope eligibility). */
  itemNames: readonly string[];
  /** Custom fields specific to this guestlist, added on top of the event's shared set. */
  extraCustomFields?: readonly CustomFieldBlueprint[];
};

export type EventBlueprint = {
  ref: string;
  name: string;
  status: "draft" | "active" | "archived";
  timezone: string;
  location?: string;
  /** Days before "now" the event was created (anchors its timeline). */
  createdDaysAgo: number;
  /** For archived events: days before now the event was archived. */
  archivedDaysAgo?: number;
  dates: readonly DateBlueprint[];
  guestlists: readonly GuestlistBlueprint[];
  items: readonly ItemBlueprint[];
  /** Shared custom-field set applied to every guestlist. */
  customFields: readonly CustomFieldBlueprint[];
};
