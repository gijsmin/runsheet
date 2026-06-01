/** Full path for the items editor leaf route: list / create / edit + tab.
 *  Mirrors TanStack's `fullPath` (no `_app` layout segment) so it can be
 *  passed directly as `navigate({ to })`. */
export const ITEM_LIST_ROUTE_PATH =
  "/$workspaceSlug/events/$eventSlug/settings/items/{-$itemId}/{-$tab}" as const;

/** Reserved itemId segment that signals create mode rather than an entity id. */
export const ITEM_NEW_RESERVED_ID = "new" as const;

/** Tab segment that selects the rules editor tab; absence selects details. */
export const ITEM_RULES_TAB_SEGMENT = "rules" as const;

/** Editor tabs surfaced by the items leaf route. */
export type ItemEditorTab = "details" | "rules";

/** Discriminated union of editor route states derived from the optional params. */
export type ItemEditorRouteState =
  | { kind: "list" }
  | { kind: "create"; tab: ItemEditorTab }
  | { kind: "edit"; itemId: string; tab: ItemEditorTab };

/** Discriminates the items leaf route's optional path params into list/create/edit states. */
export const parseItemEditorRouteState = (input: {
  itemId?: string | undefined;
  tab?: string | undefined;
}): ItemEditorRouteState => {
  const itemId = input.itemId ? input.itemId : undefined;
  if (!itemId) return { kind: "list" };

  const tab: ItemEditorTab =
    input.tab === ITEM_RULES_TAB_SEGMENT ? "rules" : "details";

  if (itemId === ITEM_NEW_RESERVED_ID) {
    return { kind: "create", tab };
  }
  return { kind: "edit", itemId, tab };
};
