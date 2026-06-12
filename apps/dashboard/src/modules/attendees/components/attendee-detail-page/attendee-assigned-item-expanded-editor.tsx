import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { useState } from "react";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";
import {
  buildDraftAllocation,
  getAddableEventDates,
} from "@/modules/attendees/lib/attendee-detail-item-edit";
import { AssignedItemAddDateDropdown } from "./attendee-assigned-item-add-date-dropdown";
import { AssignedItemAllocationEditor } from "./attendee-assigned-item-allocation-editor";
import type {
  AssignedItemGroup,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";

/**
 * The expanded area below a grouped row — a recessed band tinted to the page
 * surface (`bg-sb-bg`) that frames a white, bordered inset list so it reads as a
 * deliberate inline editor attached to the row (the page showing through the
 * card, not a loose gray panel). One editable line per date allocation,
 * plus an Add date(s) control in the footer for the item's still-unallocated valid
 * dates. Edits stage as drafts (quantity changes + newly-added dates); the footer
 * shows Done when clean and Cancel/Save changes when dirty. Save persists every
 * change in one batch via `onSaveAllocations` (passing an augmented group whose
 * allocations include the staged new-date rows), then collapses on success.
 * Escape cancels (discards drafts) + collapses. No optimistic state — server
 * truth arrives via the parent's refetch.
 */
export const AssignedItemExpandedEditor = ({
  group,
  editing,
  onClose,
}: {
  group: AssignedItemGroup;
  editing: AttendeeDetailItemEditing;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const busy = editing.busyGroupKey === group.groupKey;
  // Staged quantity per allocation key (existing + new), and the staged new dates.
  const [drafts, setDrafts] = useState<ReadonlyMap<string, number>>(
    () => new Map(),
  );
  const [addedDates, setAddedDates] = useState<readonly EventDateOption[]>([]);

  const draftKey = (eventDateId: string) => `${group.itemId}::${eventDateId}`;

  const anyDirty =
    addedDates.length > 0 ||
    group.allocations.some(
      (allocation) =>
        (drafts.get(allocation.allocationKey) ?? allocation.count) !==
        allocation.count,
    );

  const reset = () => {
    setDrafts(new Map());
    setAddedDates([]);
  };

  const cancel = () => {
    reset();
    onClose();
  };

  const setExistingValue = (key: string, next: number) =>
    setDrafts((prev) => new Map(prev).set(key, next));

  // A staged new-date row dropped to 0 is discarded entirely (it never existed).
  const setDraftValue = (date: EventDateOption, next: number) => {
    if (next <= 0) {
      setAddedDates((prev) => prev.filter((entry) => entry.id !== date.id));
      setDrafts((prev) => {
        const map = new Map(prev);
        map.delete(draftKey(date.id));
        return map;
      });
      return;
    }
    setExistingValue(draftKey(date.id), next);
  };

  const changeAddedDates = (next: readonly EventDateOption[]) => {
    const nextIds = new Set(next.map((date) => date.id));
    setAddedDates(next);
    setDrafts((prev) => {
      const map = new Map(prev);
      // Seed a default quantity of 1 for newly-selected dates.
      for (const date of next) {
        if (!map.has(draftKey(date.id))) map.set(draftKey(date.id), 1);
      }
      // Drop staged quantities for de-selected dates.
      for (const date of addedDates) {
        if (!nextIds.has(date.id)) map.delete(draftKey(date.id));
      }
      return map;
    });
  };

  const save = async () => {
    if (!anyDirty || busy) return;
    const draftAllocations = addedDates.map((date) =>
      buildDraftAllocation(group.itemId, date),
    );
    const allocations = [...group.allocations, ...draftAllocations];
    const desired = new Map(
      allocations.map((allocation) => [
        allocation.allocationKey,
        drafts.get(allocation.allocationKey) ?? allocation.count,
      ]),
    );
    const ok = await editing.onSaveAllocations(
      { ...group, allocations },
      desired,
    );
    if (ok) {
      reset();
      onClose();
    }
  };

  const itemDates = editing.itemDateOptionsByItemId.get(group.itemId) ?? [];
  const existingDateIds = new Set(
    group.allocations
      .map((allocation) => allocation.eventDateId)
      .filter((id): id is string => id !== null),
  );
  const addableDates = getAddableEventDates(itemDates, existingDateIds);
  const showAddDate = editing.canManage && addableDates.length > 0;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keydown only adds an Escape shortcut for the focusable editor controls within.
    <div
      className="border-border-1 border-t bg-sb-bg px-3.5 py-2.5"
      onKeyDown={(event) => {
        if (event.key === "Escape") cancel();
      }}
    >
      <div className="overflow-hidden rounded-md border border-border-2 bg-card">
        {group.allocations.map((allocation) => {
          const value =
            drafts.get(allocation.allocationKey) ?? allocation.count;
          return (
            <AssignedItemAllocationEditor
              key={allocation.allocationKey}
              allocation={allocation}
              value={value}
              dirty={
                drafts.has(allocation.allocationKey) &&
                value !== allocation.count
              }
              removing={
                editing.canManage && value === 0 && allocation.count > 0
              }
              canManage={editing.canManage}
              disabled={busy}
              onChange={(next) =>
                setExistingValue(allocation.allocationKey, next)
              }
            />
          );
        })}
        {addedDates.map((date) => {
          const allocation = buildDraftAllocation(group.itemId, date);
          return (
            <AssignedItemAllocationEditor
              key={allocation.allocationKey}
              allocation={allocation}
              value={drafts.get(allocation.allocationKey) ?? 1}
              dirty
              isNew
              canManage={editing.canManage}
              disabled={busy}
              onChange={(next) => setDraftValue(date, next)}
            />
          );
        })}
      </div>
      {editing.canManage ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            {showAddDate ? (
              <AssignedItemAddDateDropdown
                dates={addableDates}
                value={addedDates}
                onChange={changeAddedDates}
                disabled={busy}
              />
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {anyDirty ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={cancel}
                >
                  {t("attendees.items.cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    void save();
                  }}
                >
                  {t("attendees.items.saveChanges")}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
              >
                {t("attendees.items.done")}
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
