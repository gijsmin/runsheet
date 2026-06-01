import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import { coerceAppError } from "@/lib/app-error";
import { useEventDates } from "@/modules/events/api/use-event-dates";
import {
  type EventDateChipKind,
  getChipRowDefaults,
} from "@/modules/events/lib/event-date-chip";
import {
  draftSignature,
  draftToInput,
  type EventDateDraft,
  type EventDateRecord,
  recordsToDrafts,
} from "@/modules/events/lib/event-date-draft";
import {
  mapEventDateError,
  sortEventDates,
  validateEventDateRow,
} from "@/modules/events/lib/event-date-form";

/** Delay before an edited row is persisted, so picking dates/times settles first. */
const COMMIT_DEBOUNCE_MS = 600;

type UseEventDatesAutosaveArgs = {
  eventId: string;
  workspaceSlug: string;
  eventSlug: string;
  dates: readonly EventDateRecord[];
  disabled: boolean;
};

const makeId = (): string =>
  `date-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

const seedDrafts = (dates: readonly EventDateRecord[]): EventDateDraft[] =>
  recordsToDrafts(sortEventDates(dates));

/**
 * Settings → General per-row autosave for event dates. Holds a local draft
 * mirror seeded from the persisted records, commits each row on a trailing
 * debounce (create when new, update when already saved), and only fires when a
 * row validates clean — overlaps stay a warning and never reach the server. The
 * mirror is re-seeded only when the event changes, so the post-mutation
 * `EventBySlug` refetch never clobbers an in-progress edit or duplicates a row.
 */
export const useEventDatesAutosave = ({
  eventId,
  workspaceSlug,
  eventSlug,
  dates,
  disabled,
}: UseEventDatesAutosaveArgs) => {
  const t = useTranslation();
  const { createDate, updateDate, removeDate, saveStatus } = useEventDates({
    eventId,
    workspaceSlug,
    eventSlug,
  });

  const [drafts, setDrafts] = useState<EventDateDraft[]>(() =>
    seedDrafts(dates),
  );
  const [errorByRowId, setErrorByRowId] = useState<
    ReadonlyMap<string, TranslationKey>
  >(() => new Map());

  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const inFlightRef = useRef(new Set<string>());
  const committedSigRef = useRef(
    new Map(drafts.map((draft) => [draft.id, draftSignature(draft)])),
  );
  const seededEventIdRef = useRef(eventId);
  const commitRowRef = useRef<(rowId: string) => Promise<void>>(() =>
    Promise.resolve(),
  );

  const setError = useCallback((rowId: string, key: TranslationKey) => {
    setErrorByRowId((current) => {
      const next = new Map(current);
      next.set(rowId, key);
      return next;
    });
  }, []);

  const clearError = useCallback((rowId: string) => {
    setErrorByRowId((current) => {
      if (!current.has(rowId)) return current;
      const next = new Map(current);
      next.delete(rowId);
      return next;
    });
  }, []);

  const scheduleCommit = useCallback((rowId: string) => {
    const timers = timersRef.current;
    const existing = timers.get(rowId);
    if (existing) clearTimeout(existing);
    timers.set(
      rowId,
      setTimeout(() => {
        timers.delete(rowId);
        void commitRowRef.current(rowId);
      }, COMMIT_DEBOUNCE_MS),
    );
  }, []);

  const commitRow = useCallback(
    async (rowId: string) => {
      if (disabled) return;
      const draft = draftsRef.current.find((row) => row.id === rowId);
      if (!draft) return;
      // Only clean rows commit — missing/invalid dates and overlaps are held back.
      if (validateEventDateRow(draft, draftsRef.current).kind !== "ok") return;
      const input = draftToInput(draft);
      if (!input) return;
      const signature = draftSignature(draft);
      if (committedSigRef.current.get(rowId) === signature) return;
      if (inFlightRef.current.has(rowId)) return;

      inFlightRef.current.add(rowId);
      try {
        if (draft.serverId) {
          await updateDate(draft.serverId, input);
        } else {
          const created = await createDate(input);
          const serverId = created?.id;
          if (serverId) {
            setDrafts((rows) =>
              rows.map((row) =>
                row.id === rowId ? { ...row, serverId } : row,
              ),
            );
          }
        }
        committedSigRef.current.set(rowId, signature);
        clearError(rowId);
      } catch (error) {
        setError(rowId, mapEventDateError(coerceAppError(error)));
      } finally {
        inFlightRef.current.delete(rowId);
        // If the row changed again while saving, persist the latest value.
        const latest = draftsRef.current.find((row) => row.id === rowId);
        if (
          latest &&
          draftSignature(latest) !== committedSigRef.current.get(rowId)
        ) {
          scheduleCommit(rowId);
        }
      }
    },
    [disabled, createDate, updateDate, clearError, setError, scheduleCommit],
  );
  commitRowRef.current = commitRow;

  // Re-seed only when the event changes — never on a post-mutation refetch.
  useEffect(() => {
    if (seededEventIdRef.current === eventId) return;
    seededEventIdRef.current = eventId;
    const seeded = seedDrafts(dates);
    setDrafts(seeded);
    committedSigRef.current = new Map(
      seeded.map((draft) => [draft.id, draftSignature(draft)]),
    );
    setErrorByRowId(new Map());
    for (const timer of timersRef.current.values()) clearTimeout(timer);
    timersRef.current.clear();
    inFlightRef.current.clear();
  }, [eventId, dates]);

  // Clear pending commit timers on unmount.
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const onUpdateRow = useCallback(
    (id: string, patch: Partial<EventDateDraft>) => {
      setDrafts((rows) =>
        rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
      );
      scheduleCommit(id);
    },
    [scheduleCommit],
  );

  const onAddPreset = useCallback(
    (kind: EventDateChipKind) => {
      const defaults = getChipRowDefaults(kind);
      setDrafts((rows) => [
        ...rows,
        {
          id: makeId(),
          name: defaults.nameKey ? t(defaults.nameKey) : null,
          isShowDay: defaults.isShowDay,
          startsAt: null,
          endsAt: null,
        },
      ]);
    },
    [t],
  );

  const onDuplicateRow = useCallback((id: string) => {
    setDrafts((rows) => {
      const source = rows.find((row) => row.id === id);
      if (!source) return rows;
      return [
        ...rows,
        {
          id: makeId(),
          name: source.name,
          isShowDay: source.isShowDay,
          startsAt: source.startsAt,
          endsAt: source.endsAt,
        },
      ];
    });
  }, []);

  const onRemoveRow = useCallback(
    (id: string) => {
      const timer = timersRef.current.get(id);
      if (timer) {
        clearTimeout(timer);
        timersRef.current.delete(id);
      }
      const draft = draftsRef.current.find((row) => row.id === id);
      if (!draft) return;
      committedSigRef.current.delete(id);
      if (!draft.serverId) {
        setDrafts((rows) => rows.filter((row) => row.id !== id));
        clearError(id);
        return;
      }
      const serverId = draft.serverId;
      void (async () => {
        try {
          await removeDate(serverId);
          setDrafts((rows) => rows.filter((row) => row.id !== id));
          clearError(id);
        } catch (error) {
          setError(id, mapEventDateError(coerceAppError(error)));
        }
      })();
    },
    [removeDate, clearError, setError],
  );

  const persisted = drafts.filter((draft) => draft.serverId);
  const lockedRemoveRowId =
    persisted.length === 1 ? persisted[0]?.id : undefined;

  return {
    drafts,
    errorByRowId,
    lockedRemoveRowId,
    saveStatus,
    onUpdateRow,
    onAddPreset,
    onDuplicateRow,
    onRemoveRow,
  };
};
