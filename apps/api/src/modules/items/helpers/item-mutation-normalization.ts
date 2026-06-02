import type { Item } from "@runsheet/database";
import type { CreateItemInput, UpdateItemInput } from "@runsheet/validation";
import type { ItemScalarPatch } from "./update-metadata";

export const eventDateIdsForCreate = (
  input: CreateItemInput,
): readonly string[] =>
  input.appliesToMode === "specific_dates" ? (input.eventDateIds ?? []) : [];

export const eventDateIdsForUpdate = (
  input: UpdateItemInput,
): readonly string[] | undefined =>
  input.appliesToMode === undefined
    ? undefined
    : input.appliesToMode === "specific_dates"
      ? (input.eventDateIds ?? [])
      : [];

export const guestlistIdsForCreate = (
  input: CreateItemInput,
): readonly string[] => input.guestlistIds ?? [];

export const guestlistIdsForUpdate = (
  input: UpdateItemInput,
): readonly string[] | undefined => input.guestlistIds;

export const quantityLimitModeForCreate = (
  input: CreateItemInput,
): Item["quantityLimitMode"] =>
  input.quantityLimitMode ??
  (input.quantityLimit === null || input.quantityLimit === undefined
    ? "unlimited"
    : "total");

export const buildChangedItemScalarPatch = (
  item: Item,
  input: Pick<
    UpdateItemInput,
    | "name"
    | "description"
    | "category"
    | "appliesToMode"
    | "assignmentScope"
    | "quantityLimitMode"
    | "quantityLimit"
    | "color"
    | "icon"
  >,
): ItemScalarPatch => {
  const patch: ItemScalarPatch = {};
  assignIfChanged(patch, item, "name", input.name);
  assignIfChanged(patch, item, "description", input.description);
  assignIfChanged(patch, item, "category", input.category);
  assignIfChanged(patch, item, "appliesToMode", input.appliesToMode);
  assignIfChanged(patch, item, "assignmentScope", input.assignmentScope);
  assignIfChanged(patch, item, "quantityLimitMode", input.quantityLimitMode);
  assignIfChanged(patch, item, "quantityLimit", input.quantityLimit);
  assignIfChanged(patch, item, "color", input.color);
  assignIfChanged(patch, item, "icon", input.icon);
  return patch;
};

const assignIfChanged = <K extends keyof ItemScalarPatch>(
  patch: ItemScalarPatch,
  item: Pick<Item, K>,
  key: K,
  value: ItemScalarPatch[K] | undefined,
): void => {
  if (value === undefined || Object.is(item[key], value)) return;
  patch[key] = value;
};
