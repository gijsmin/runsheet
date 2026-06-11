import { Button } from "@runsheet/ui/components/ui/button";
import { useState } from "react";
import { AssignedItemAllocationEditor } from "./attendee-assigned-item-allocation-editor";
import type {
  AssignedItemGroup,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";

/**
 * The expanded area below a grouped row — visually part of the same list item
 * (left brand accent + surface bg). One editable line per date allocation, with
 * staged drafts and an explicit footer (Cancel/Save when dirty, Done when clean).
 * Save persists every changed allocation in one batch via `onSaveAllocations`,
 * then collapses on success. Escape cancels (discards drafts) + collapses. No
 * optimistic state — server truth arrives via the parent's refetch.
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
  const busy = editing.busyGroupKey === group.groupKey;
  const [drafts, setDrafts] = useState<ReadonlyMap<string, number>>(
    () => new Map(),
  );

  const valueFor = (key: string, count: number) => drafts.get(key) ?? count;
  const isDirty = (key: string, count: number) =>
    drafts.has(key) && drafts.get(key) !== count;
  const anyDirty = group.allocations.some((allocation) =>
    isDirty(allocation.allocationKey, allocation.count),
  );

  const setDraft = (key: string, next: number) =>
    setDrafts((prev) => new Map(prev).set(key, next));

  const cancel = () => {
    setDrafts(new Map());
    onClose();
  };

  const save = async () => {
    if (!anyDirty || busy) return;
    const desired = new Map(
      group.allocations.map((allocation) => [
        allocation.allocationKey,
        valueFor(allocation.allocationKey, allocation.count),
      ]),
    );
    const ok = await editing.onSaveAllocations(group, desired);
    if (ok) {
      setDrafts(new Map());
      onClose();
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keydown only adds an Escape shortcut for the focusable editor controls within.
    <div
      className="border-border-1 border-t border-l-2 border-l-brand bg-surface"
      onKeyDown={(event) => {
        if (event.key === "Escape") cancel();
      }}
    >
      {group.allocations.map((allocation) => (
        <AssignedItemAllocationEditor
          key={allocation.allocationKey}
          allocation={allocation}
          value={valueFor(allocation.allocationKey, allocation.count)}
          dirty={isDirty(allocation.allocationKey, allocation.count)}
          canManage={editing.canManage}
          disabled={busy}
          onChange={(next) => setDraft(allocation.allocationKey, next)}
        />
      ))}
      {editing.canManage ? (
        <div className="flex items-center justify-end gap-2 border-border-1 border-t px-3 py-2">
          {anyDirty ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={cancel}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={busy}
                onClick={() => {
                  void save();
                }}
              >
                Save
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Done
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
};
