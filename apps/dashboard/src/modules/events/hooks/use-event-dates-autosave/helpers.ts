import {
  draftSignature,
  type EventDateDraft,
  type EventDateRecord,
  recordsToDrafts,
} from "@/modules/events/lib/event-date-draft";
import { sortEventDates } from "@/modules/events/lib/event-date-form";

export const COMMIT_DEBOUNCE_MS = 600;

export const makeEventDateDraftId = (): string =>
  `date-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

export const seedEventDateDrafts = (
  dates: readonly EventDateRecord[],
): EventDateDraft[] => recordsToDrafts(sortEventDates(dates));

export const createCommittedSignatureMap = (
  drafts: readonly EventDateDraft[],
): Map<string, string> =>
  new Map(drafts.map((draft) => [draft.id, draftSignature(draft)]));

export const clearCommitTimers = (
  timers: Map<string, ReturnType<typeof setTimeout>>,
): void => {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
};

export const getLockedRemoveRowId = (
  drafts: readonly EventDateDraft[],
): string | undefined => {
  const persisted = drafts.filter((draft) => draft.serverId);
  return persisted.length === 1 ? persisted[0]?.id : undefined;
};
