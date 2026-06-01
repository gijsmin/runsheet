import type {
  Item,
  ItemAppliesToMode,
  ItemAssignmentScope,
  ItemCategory,
  ItemQuantityLimitMode,
} from "@runsheet/database";
import type { IdDiff } from "./id-diff";
import { idDiffHasChanges } from "./id-diff";

export type ItemScalarPatch = Partial<{
  name: string;
  description: string | null;
  category: ItemCategory;
  appliesToMode: ItemAppliesToMode;
  assignmentScope: ItemAssignmentScope | null;
  quantityLimitMode: ItemQuantityLimitMode | null;
  quantityLimit: number | null;
  color: string | null;
  icon: string | null;
}>;

export type ItemUpdateActivityMetadata = Record<string, unknown>;

export const buildItemUpdateActivityMetadata = (args: {
  current: Item;
  patch: ItemScalarPatch;
  dateDiff?: IdDiff | null;
  guestlistDiff?: IdDiff | null;
}): ItemUpdateActivityMetadata => {
  const metadata: ItemUpdateActivityMetadata = {};
  if (args.patch.name !== undefined && args.patch.name !== args.current.name) {
    metadata.name = { changed: true };
  }
  if (
    args.patch.description !== undefined &&
    args.patch.description !== args.current.description
  ) {
    metadata.description = { changed: true };
  }
  addDelta(metadata, "category", args.current.category, args.patch.category);
  addDelta(
    metadata,
    "applies_to_mode",
    args.current.appliesToMode,
    args.patch.appliesToMode,
  );
  addDelta(
    metadata,
    "assignment_scope",
    args.current.assignmentScope,
    args.patch.assignmentScope,
  );
  addDelta(
    metadata,
    "quantity_limit_mode",
    args.current.quantityLimitMode,
    args.patch.quantityLimitMode,
  );
  addDelta(metadata, "color", args.current.color, args.patch.color);
  addDelta(metadata, "icon", args.current.icon, args.patch.icon);
  addDelta(
    metadata,
    "quantity_limit",
    args.current.quantityLimit,
    args.patch.quantityLimit,
  );

  if (args.dateDiff && idDiffHasChanges(args.dateDiff)) {
    metadata.added = args.dateDiff.added;
    metadata.removed = args.dateDiff.removed;
  }
  if (args.guestlistDiff && idDiffHasChanges(args.guestlistDiff)) {
    metadata.guestlists = {
      added: args.guestlistDiff.added,
      removed: args.guestlistDiff.removed,
    };
  }
  return metadata;
};

export const itemUpdateMetadataHasChanges = (
  metadata: ItemUpdateActivityMetadata,
): boolean => Object.keys(metadata).length > 0;

const addDelta = (
  metadata: ItemUpdateActivityMetadata,
  key: string,
  from: unknown,
  to: unknown,
): void => {
  if (to === undefined || Object.is(from, to)) return;
  metadata[key] = { from, to };
};
