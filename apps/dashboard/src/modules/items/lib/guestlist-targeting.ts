import type { NamedReference } from "@/modules/items/lib/applies-to-helpers";
import { idSelectionReducer } from "@/modules/items/lib/id-selection";

export const getGuestlistTargetingSummaryModel = (
  guestlists: readonly NamedReference[],
):
  | { kind: "all_guestlists" }
  | { kind: "selected_guestlists"; count: number; names: string[] } => {
  if (guestlists.length === 0) return { kind: "all_guestlists" };
  return {
    kind: "selected_guestlists",
    count: guestlists.length,
    names: guestlists.map(
      (guestlist) => guestlist.name?.trim() || guestlist.id,
    ),
  };
};

export const guestlistTargetingReducer = idSelectionReducer;
