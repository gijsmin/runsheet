import type { CreateEventFormState, CreateEventPayload } from "./types";

const emptyToUndefined = (
  value: string | null | undefined,
): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

export const buildCreateEventPayload = (
  state: CreateEventFormState,
): CreateEventPayload => {
  const dateIndexByRowId = new Map(
    state.dates.map((date, index) => [date.id, index]),
  );
  const guestlistIndexByRowId = new Map(
    state.guestlists.map((guestlist, index) => [guestlist.id, index]),
  );

  const payload: CreateEventPayload = {
    name: state.name.trim(),
    timezone: state.timezone,
    dates: state.dates.flatMap((date) => {
      if (!date.startsAt || !date.endsAt) return [];
      const row: CreateEventPayload["dates"][number] = {
        startsAt: date.startsAt.toISOString(),
        endsAt: date.endsAt.toISOString(),
        isShowDay: date.isShowDay,
      };
      const name = emptyToUndefined(date.name);
      if (name) row.name = name;
      return [row];
    }),
    guestlists: state.guestlists.map((guestlist) => {
      const row: CreateEventPayload["guestlists"][number] = {
        name: guestlist.name.trim(),
      };
      const description = emptyToUndefined(guestlist.description);
      const color = emptyToUndefined(guestlist.color);
      if (description) row.description = description;
      if (color) row.color = color;
      return row;
    }),
  };

  const description = emptyToUndefined(state.description);
  const location = emptyToUndefined(state.location);
  const slug = emptyToUndefined(state.slug);
  if (description) payload.description = description;
  if (location) payload.location = location;
  if (slug) payload.slug = slug;

  if (state.items.length > 0) {
    payload.items = state.items.map((item) => {
      const eventDateIndices =
        item.appliesToMode === "SPECIFIC_DATES"
          ? item.dateRowIds.flatMap((rowId) => {
              const index = dateIndexByRowId.get(rowId);
              return index === undefined ? [] : [index];
            })
          : [];
      const guestlistIndices = item.guestlistRowIds.flatMap((rowId) => {
        const index = guestlistIndexByRowId.get(rowId);
        return index === undefined ? [] : [index];
      });
      const quantityLimit = emptyToUndefined(item.quantityLimit);
      const row: NonNullable<CreateEventPayload["items"]>[number] = {
        name: item.name.trim(),
        category: item.category,
        appliesToMode: item.appliesToMode,
      };
      const description = emptyToUndefined(item.description);
      const color = emptyToUndefined(item.color);
      const icon = emptyToUndefined(item.icon);
      if (description) row.description = description;
      if (eventDateIndices.length > 0) row.eventDateIndices = eventDateIndices;
      if (guestlistIndices.length > 0) row.guestlistIndices = guestlistIndices;
      if (item.assignmentScope) row.assignmentScope = item.assignmentScope;
      if (item.quantityLimitMode)
        row.quantityLimitMode = item.quantityLimitMode;
      if (quantityLimit) row.quantityLimit = Number(quantityLimit);
      if (color) row.color = color;
      if (icon) row.icon = icon;
      return row;
    });
  }

  return payload;
};
