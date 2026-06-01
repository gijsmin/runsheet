/**
 * Shared client model for an editable event date. Both the create flow
 * (buffered, submitted in one mutation) and Settings → General (per-row
 * autosave) edit rows of this shape.
 *
 * `id` is a stable client key (React key + callback identity + create payload
 * index map). `serverId` is present only once the row is persisted, so it
 * distinguishes a transient **draft** (no `serverId`) from a **saved** row.
 */
export type EventDateDraft = {
  id: string;
  serverId?: string;
  name: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  isShowDay: boolean;
};

/** Persisted event date as returned by the `EventDateFields` fragment. */
export type EventDateRecord = {
  id: string;
  startsAt: string;
  endsAt: string;
  name: string | null;
  isShowDay: boolean;
};

/** The shape consumed by `createEventDate` / `updateEventDate`. */
export type EventDateInput = {
  startsAt: string;
  endsAt: string;
  name: string | null;
  isShowDay: boolean;
};

const trimmedNameOrNull = (name: string | null): string | null => {
  const trimmed = name?.trim();
  return trimmed ? trimmed : null;
};

/** Seeds editable drafts from persisted records, keeping order. */
export const recordsToDrafts = (
  records: readonly EventDateRecord[],
): EventDateDraft[] =>
  records.map((record) => ({
    id: record.id,
    serverId: record.id,
    name: record.name,
    startsAt: new Date(record.startsAt),
    endsAt: new Date(record.endsAt),
    isShowDay: record.isShowDay,
  }));

/** Maps a persistable draft to a mutation input, or null when not persistable. */
export const draftToInput = (draft: EventDateDraft): EventDateInput | null => {
  if (!draft.startsAt || !draft.endsAt) return null;
  return {
    startsAt: draft.startsAt.toISOString(),
    endsAt: draft.endsAt.toISOString(),
    name: trimmedNameOrNull(draft.name),
    isShowDay: draft.isShowDay,
  };
};

/**
 * A stable fingerprint of the fields that get persisted. Used to skip redundant
 * autosaves; deliberately ignores `id`/`serverId` so reconciling a new server
 * id never looks like a content change.
 */
export const draftSignature = (draft: EventDateDraft): string =>
  JSON.stringify({
    startsAt: draft.startsAt?.getTime() ?? null,
    endsAt: draft.endsAt?.getTime() ?? null,
    name: trimmedNameOrNull(draft.name),
    isShowDay: draft.isShowDay,
  });
