import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { useDebouncedCallback } from "@/lib/use-debounced-callback";
import { EventDateSelectorMulti } from "@/modules/attendees/components/item-assignment/event-date-selector";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";
import {
  getEventDateMode,
  shouldShowAttendeeDateSelector,
} from "@/modules/attendees/lib/event-date-behavior";
import type { AttendeeDetailDatesEditing } from "./attendee-detail-actions";
import { BlockHeader } from "./attendee-detail-page-blocks";

/** Debounce window so a quick deselect→reselect swap saves once, as the final set. */
const DATES_SAVE_DELAY_MS = 500;

/** Stable, order-independent content key for a set of ids. */
const dateSetKey = (ids: readonly string[]): string =>
  [...ids].sort().join("\u0000");

/**
 * Attending dates on the main detail page. The selected dates define the
 * Assigned-items matrix's date columns, so this sits directly above it.
 *
 * Editable in place when the viewer has `attendee.update`: chips toggle instantly
 * (optimistic local state — you can swap dates freely, but the last selected date
 * can't be removed: `minSelected={1}` makes that a no-op), and a **debounced**
 * save persists the settled set. We re-sync to the server value only when its
 * *content* changes (a confirmed save or external edit) and no save is queued —
 * never on a spurious re-render — so the chip never flickers mid-save. A rejected
 * save (e.g. a removed date still has assigned items) reverts the selection and
 * the runner toasts why. Shown only for multi-date events; single/zero-date events
 * hide it (single-date attendance is implicit — there is nothing to edit).
 */
export const AttendeeDetailDatesSection = ({
  dates,
  value,
  editing,
  className,
}: {
  dates: readonly EventDateOption[];
  /** The attendee's selected event date ids (server truth). */
  value: readonly string[];
  editing?: AttendeeDetailDatesEditing | undefined;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  const canEdit = editing?.canEdit ?? false;
  const saving = editing?.saving ?? false;

  const [local, setLocal] = useState<readonly string[]>(value);
  const serverRef = useRef(value);
  serverRef.current = value;

  const onSave = editing?.onSave;
  const debouncedSave = useDebouncedCallback((next: string[]) => {
    if (!onSave) return;
    void onSave(next).then((ok) => {
      // Revert a rejected/failed change to the latest server value.
      if (!ok) setLocal(serverRef.current);
    });
  }, DATES_SAVE_DELAY_MS);

  // Re-sync to the server value only when its content changes (keyed on the ids,
  // not the array reference) and no save is queued — so a re-render mid-save can't
  // clobber the optimistic selection and flicker the chip.
  const serverKey = dateSetKey(value);
  useEffect(() => {
    if (!debouncedSave.isPending()) setLocal(serverRef.current);
  }, [serverKey, debouncedSave]);

  if (!shouldShowAttendeeDateSelector(getEventDateMode(dates))) return null;

  const handleChange = (next: string[]) => {
    if (!canEdit) return;
    setLocal(next);
    debouncedSave.call(next);
  };

  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader
        title={t("attendees.detail.dates.title")}
        action={
          <span className="text-or text-text-3">
            {saving
              ? t("attendees.detail.dates.saving")
              : t("attendees.detail.dates.help")}
          </span>
        }
      />
      {/* Uncarded: the selected dates define the matrix columns below, so this
          reads as part of the same items workflow rather than a separate card. */}
      <div className="px-0.5">
        <EventDateSelectorMulti
          dates={dates}
          value={local}
          disabled={!canEdit}
          minSelected={1}
          onChange={handleChange}
        />
      </div>
    </section>
  );
};
