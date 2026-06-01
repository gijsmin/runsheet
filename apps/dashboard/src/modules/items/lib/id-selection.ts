export type IdSelectionAction =
  | { type: "set"; ids: readonly string[] }
  | { type: "toggle"; id: string }
  | { type: "clear" };

export const idSelectionReducer = (
  selectedIds: readonly string[],
  action: IdSelectionAction,
): string[] => {
  if (action.type === "clear") return [];
  if (action.type === "set") return uniqueIds(action.ids);
  const selected = new Set(selectedIds);
  if (selected.has(action.id)) {
    selected.delete(action.id);
  } else {
    selected.add(action.id);
  }
  return [...selected];
};

const uniqueIds = (ids: readonly string[]): string[] => [...new Set(ids)];
