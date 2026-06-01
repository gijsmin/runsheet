import { idSelectionReducer } from "@/modules/items/lib/id-selection";

export type ItemAppliesToMode = "SPECIFIC_DATES" | "NOT_DATE_SPECIFIC";

export type NamedReference = {
  id: string;
  name?: string | null | undefined;
};

export const getAppliesToSummaryModel = (args: {
  appliesToMode: ItemAppliesToMode;
  dates: readonly NamedReference[];
}):
  | { kind: "all_dates" }
  | { kind: "specific_dates"; count: number; names: string[] } => {
  if (args.appliesToMode === "NOT_DATE_SPECIFIC") {
    return { kind: "all_dates" };
  }
  return {
    kind: "specific_dates",
    count: args.dates.length,
    names: args.dates.map((date) => date.name?.trim() || date.id),
  };
};

export const dateSelectionReducer = idSelectionReducer;
