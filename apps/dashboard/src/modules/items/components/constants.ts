import type {
  ItemCategory,
  ItemIconKey,
} from "@/modules/items/components/types";

export const DEFAULT_ITEM_COLOR = "#8B5CF6";
export const DEFAULT_ITEM_ICON = "wristband";

export const ITEM_CATEGORY_OPTIONS: readonly ItemCategory[] = [
  "ACCESS",
  "VOUCHER",
  "LOGISTICS",
  "EQUIPMENT",
  "MERCH",
  "OTHER",
];

export const ITEM_COLOR_OPTIONS = [
  "#8B5CF6",
  "#5E6AD2",
  "#1E5C7E",
  "#15824B",
  "#D97706",
  "#C8362D",
  "#9C2B49",
  "#475567",
  "#5347A8",
  "#A8541C",
] as const;

export const ITEM_ICON_OPTIONS: readonly {
  key: ItemIconKey;
  label: string;
}[] = [
  { key: DEFAULT_ITEM_ICON, label: "Wristband" },
  { key: "voucher", label: "Voucher" },
  { key: "meal", label: "Meal voucher" },
  { key: "drink", label: "Drink tokens" },
  { key: "parking", label: "Parking" },
  { key: "forklift", label: "Forklift" },
  { key: "radio", label: "Radio" },
  { key: "box", label: "Box" },
  { key: "key", label: "Key" },
  { key: "tshirt", label: "T-shirt" },
  { key: "merch", label: "Merch pack" },
  { key: "press", label: "Press" },
] as const;
