/** Full path for the guestlists editor leaf route: list / create / edit + tab.
 *  Mirrors TanStack's `fullPath` (no `_app` layout segment) so it can be
 *  passed directly as `navigate({ to })`. */
export const GUESTLIST_LIST_ROUTE_PATH =
  "/$workspaceSlug/events/$eventSlug/settings/guestlists/{-$guestlistId}/{-$tab}" as const;

/** Reserved guestlistId segment that signals create mode rather than an entity id. */
export const GUESTLIST_NEW_RESERVED_ID = "new" as const;

/** Tab segment that selects the custom-fields editor tab; absence selects details. */
export const GUESTLIST_FIELDS_TAB_SEGMENT = "fields" as const;

/** Editor tabs surfaced by the guestlists leaf route. */
export type GuestlistEditorTab = "details" | "fields";

/** Discriminated union of editor route states derived from the optional params. */
export type GuestlistEditorRouteState =
  | { kind: "list" }
  | { kind: "create"; tab: "details" }
  | { kind: "edit"; guestlistId: string; tab: GuestlistEditorTab };

/** Discriminates the guestlists leaf route's optional path params into
 *  list/create/edit states. Never throws on unknown tab values, and forces the
 *  details tab in create mode — custom fields only exist after the guestlist is
 *  saved, so `/new/fields` collapses to create + details. */
export const parseGuestlistEditorRouteState = (input: {
  guestlistId?: string | undefined;
  tab?: string | undefined;
}): GuestlistEditorRouteState => {
  const guestlistId = input.guestlistId ? input.guestlistId : undefined;
  if (!guestlistId) return { kind: "list" };

  if (guestlistId === GUESTLIST_NEW_RESERVED_ID) {
    return { kind: "create", tab: "details" };
  }

  const tab: GuestlistEditorTab =
    input.tab === GUESTLIST_FIELDS_TAB_SEGMENT ? "fields" : "details";
  return { kind: "edit", guestlistId, tab };
};
