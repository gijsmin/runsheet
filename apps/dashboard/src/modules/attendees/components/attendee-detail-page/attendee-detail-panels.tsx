import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  PlusIcon,
  UserPlusIcon,
} from "lucide-react";
import { useState } from "react";
import { AssignedItemRow } from "./attendee-assigned-item-row";
import {
  AuditTimeline,
  Block,
  BlockHeader,
  NoteAvatar,
  NoteItem,
  PropRow,
  SecLink,
  Surface,
} from "./attendee-detail-page-blocks";
import type {
  AttendeeDetailData,
  AttendeeDetailEditing,
  AttendeeDetailItemEditing,
  DetailField,
  LifecycleTone,
} from "./attendee-detail-view-model";
import { EditableDetailRow } from "./editable-detail-row";

const STATUS_DOT: Record<LifecycleTone, string> = {
  pending: "bg-status-yellow",
  approved: "bg-status-green",
  declined: "bg-status-red",
  issued: "bg-foreground",
};

const OVERVIEW_HISTORY_IDS = [
  "h-wristband",
  "h-email",
  "h-parking",
  "h-plus-one",
];

/** Overview shows at most this many grouped item rows before linking to the Items tab. */
const OVERVIEW_ITEM_GROUP_CAP = 6;

const DetailRow = ({
  field,
  editing,
}: {
  field: DetailField;
  editing?: AttendeeDetailEditing | undefined;
}) => {
  const customField =
    editing && field.fieldId
      ? editing.activeFields.find((entry) => entry.id === field.fieldId)
      : undefined;
  if (editing && customField) {
    return (
      <EditableDetailRow
        label={field.key}
        field={customField}
        value={editing.storedById.get(customField.id) ?? null}
        activeFields={editing.activeFields}
        storedById={editing.storedById}
        onCommit={editing.onSaveCustomFields}
        readOnly={!editing.canEditFields}
      />
    );
  }
  return <PropRow field={field} />;
};

const DetailsSection = ({
  data,
  expanded,
  onToggle,
  editing,
  className,
}: {
  data: AttendeeDetailData;
  expanded: boolean;
  onToggle: () => void;
  editing?: AttendeeDetailEditing | undefined;
  className?: string;
}) => (
  <section className={cn("w-full min-w-0", className)}>
    <BlockHeader title="Attendee details" />
    <Surface>
      {data.details.map((field) => (
        <DetailRow key={field.key} field={field} editing={editing} />
      ))}
      {expanded
        ? data.detailsOverflow.map((field) => (
            <DetailRow key={field.key} field={field} editing={editing} />
          ))
        : null}
      {data.detailsOverflow.length > 0 ? (
        <Button
          type="button"
          variant="ghost"
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex h-auto w-full justify-start rounded-none border-border-1 border-x-0 border-t border-b-0 px-3.5 py-2 font-medium text-brand text-xxs hover:bg-hover"
        >
          <ChevronDownIcon
            aria-hidden="true"
            className={cn("size-3.5 text-brand", expanded && "rotate-180")}
          />
          <span>
            {expanded
              ? "Show fewer fields"
              : `Show ${data.detailsOverflow.length} more fields`}
          </span>
        </Button>
      ) : null}
    </Surface>
  </section>
);

const EmptyState = ({
  label,
  actionLabel,
  icon = "plus",
  onAction,
}: {
  label: string;
  actionLabel: string;
  icon?: "plus" | "user-plus";
  onAction?: (() => void) | undefined;
}) => (
  <Surface>
    <div className="flex items-center justify-between gap-3 px-3.5 py-3.5">
      <span className="text-text-3 text-xs">{label}</span>
      <Button size="xs" variant="outline" onClick={onAction}>
        {icon === "user-plus" ? (
          <UserPlusIcon className="size-3" aria-hidden="true" />
        ) : (
          <PlusIcon className="size-3" aria-hidden="true" />
        )}
        {actionLabel}
      </Button>
    </div>
  </Surface>
);

const AssignedItemsSection = ({
  data,
  withSummaryLine,
  onViewAllItems,
  itemEditing,
  className,
}: {
  data: AttendeeDetailData;
  withSummaryLine?: boolean;
  /**
   * Overview-only: when set and there are more groups than the cap, render the
   * first {@link OVERVIEW_ITEM_GROUP_CAP} rows + a "View all items" link. The
   * Items tab passes nothing and renders the full grouped list.
   */
  onViewAllItems?: (() => void) | undefined;
  /** Quick-edit context (absent in Storybook → rows stay read-only). */
  itemEditing?: AttendeeDetailItemEditing | undefined;
  className?: string;
}) => {
  const groups = data.assignedItems;
  const isEmpty = groups.length === 0;
  const summary = data.assignedItemsSummary;
  const capped =
    onViewAllItems !== undefined && groups.length > OVERVIEW_ITEM_GROUP_CAP;
  const visible = capped ? groups.slice(0, OVERVIEW_ITEM_GROUP_CAP) : groups;
  // One expanded row at a time within this section.
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader
        title="Assigned items"
        count={data.assignedItemsTotal || undefined}
        action={
          isEmpty ? undefined : (
            <Button size="xs" variant="outline">
              <PlusIcon className="size-3" aria-hidden="true" />
              Assign item
            </Button>
          )
        }
      />
      {isEmpty ? (
        <EmptyState label="No assigned items" actionLabel="Assign item" />
      ) : (
        <>
          {withSummaryLine ? (
            <div className="px-0.5 pb-3 text-text-3 text-xxs tabular-nums">
              {summary.total} assigned · {summary.approved} approved ·{" "}
              {summary.pending} pending
            </div>
          ) : null}
          <Surface>
            {visible.map((group) => (
              <AssignedItemRow
                key={group.groupKey}
                group={group}
                editing={itemEditing}
                showAllAllocations={withSummaryLine ?? false}
                expanded={expandedKey === group.groupKey}
                onToggleExpand={() =>
                  setExpandedKey((key) =>
                    key === group.groupKey ? null : group.groupKey,
                  )
                }
              />
            ))}
            {capped ? (
              <SecLink onClick={onViewAllItems}>View all items</SecLink>
            ) : null}
          </Surface>
        </>
      )}
    </section>
  );
};

const LatestNoteSection = ({
  data,
  onAddNote,
  className,
}: {
  data: AttendeeDetailData;
  onAddNote: () => void;
  className?: string;
}) => (
  <section className={cn("w-full min-w-0", className)}>
    <BlockHeader title="Latest note" />
    {data.notes.length === 0 ? (
      <EmptyState
        label="No notes"
        actionLabel="Add note"
        onAction={onAddNote}
      />
    ) : (
      <Surface>
        <Button
          type="button"
          variant="ghost"
          onClick={onAddNote}
          className="flex h-auto w-full justify-start rounded-none px-3.5 py-3 text-left hover:bg-hover"
        >
          <NoteAvatar initials={data.user.initials} className="size-6" />
          <span className="text-text-4 text-xs">Add internal note…</span>
        </Button>
        {data.notes[0] ? <NoteItem note={data.notes[0]} /> : null}
        <SecLink>View all notes</SecLink>
      </Surface>
    )}
  </section>
);

const SummarySection = ({
  data,
  className,
}: {
  data: AttendeeDetailData;
  className?: string;
}) => (
  <section className={cn("w-full min-w-0", className)}>
    <BlockHeader title="Record summary" />
    <Surface className="py-1">
      {data.summary.map((row) => (
        <div
          key={row.key}
          className="grid grid-cols-[auto_1fr] items-center gap-2.5 px-3.5 py-2 text-xxs [&+&]:border-border-1 [&+&]:border-t"
        >
          <span className="text-text-3">{row.key}</span>
          {row.status ? (
            <span className="inline-flex justify-self-end items-center gap-1.5 font-medium text-foreground">
              <span
                className={cn("size-2 rounded-full", STATUS_DOT[row.status])}
              />
              {row.value}
            </span>
          ) : (
            <span className="truncate text-right font-medium text-foreground tabular-nums">
              {row.value}
            </span>
          )}
        </div>
      ))}
    </Surface>
  </section>
);

const RelatedSection = ({
  data,
  className,
}: {
  data: AttendeeDetailData;
  className?: string;
}) => {
  const isEmpty = data.related.length === 0;
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader
        title="Related attendees"
        count={data.related.length || undefined}
        action={
          isEmpty ? undefined : (
            <Button size="xs" variant="outline">
              <UserPlusIcon className="size-3" aria-hidden="true" />
              Add
            </Button>
          )
        }
      />
      {isEmpty ? (
        <EmptyState
          label="No related attendees"
          actionLabel="Add"
          icon="user-plus"
        />
      ) : (
        <Surface>
          {data.related.map((related) => (
            <div
              key={related.id}
              className="grid grid-cols-[1fr_14px] items-center gap-2.5 px-3.5 py-2 transition-colors hover:bg-gray-50 dark:hover:bg-hover [&+&]:border-border-1 [&+&]:border-t"
            >
              <div className="min-w-0">
                <div className="truncate font-medium text-foreground">
                  {related.name}
                </div>
                <div className="mt-0.5 truncate text-or text-text-3">
                  <span className="text-text-2">{related.relation}</span> ·{" "}
                  {related.meta.join(" · ")}
                </div>
              </div>
              <ChevronRightIcon className="size-3.5 text-text-4" aria-hidden />
            </div>
          ))}
        </Surface>
      )}
    </section>
  );
};

const LatestHistorySection = ({
  data,
  className,
}: {
  data: AttendeeDetailData;
  className?: string;
}) => {
  const entries = data.history.filter((entry) =>
    OVERVIEW_HISTORY_IDS.includes(entry.id),
  );
  if (entries.length === 0) return null;

  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title="Latest history" />
      <Surface>
        <AuditTimeline entries={entries} />
        <SecLink>View full history</SecLink>
      </Surface>
    </section>
  );
};

export const AttendeeDetailOverviewPanel = ({
  data,
  expanded,
  onToggleFields,
  onAddNote,
  onViewAllItems,
  editing,
  itemEditing,
}: {
  data: AttendeeDetailData;
  expanded: boolean;
  onToggleFields: () => void;
  onAddNote: () => void;
  /** Jump to the Items tab from the overview's capped "View all items" link. */
  onViewAllItems: () => void;
  editing?: AttendeeDetailEditing | undefined;
  itemEditing?: AttendeeDetailItemEditing | undefined;
}) => (
  <div
    data-component="AttendeeDetailOverviewPanel"
    className="mt-5 grid grid-cols-[minmax(0,1fr)_300px] items-start gap-6 max-xl:grid-cols-1 max-xl:gap-6.5 max-lg:flex max-lg:flex-col max-lg:items-stretch max-lg:gap-5"
  >
    <div className="flex min-w-0 flex-col gap-7 max-lg:contents">
      <DetailsSection
        data={data}
        expanded={expanded}
        onToggle={onToggleFields}
        editing={editing}
        className="max-lg:order-1"
      />
      <AssignedItemsSection
        data={data}
        onViewAllItems={onViewAllItems}
        itemEditing={itemEditing}
        className="max-lg:order-2"
      />
      <LatestNoteSection
        data={data}
        onAddNote={onAddNote}
        className="max-lg:order-5"
      />
    </div>
    <div className="sticky top-0 flex min-w-0 flex-col gap-6 max-xl:static max-lg:contents">
      <SummarySection data={data} className="max-lg:order-3" />
      <RelatedSection data={data} className="max-lg:order-4" />
      <LatestHistorySection data={data} className="max-lg:order-6" />
    </div>
  </div>
);

export const AttendeeDetailItemsPanel = ({
  data,
  itemEditing,
}: {
  data: AttendeeDetailData;
  itemEditing?: AttendeeDetailItemEditing | undefined;
}) => (
  <div className="mt-6 max-w-230">
    <AssignedItemsSection
      data={data}
      withSummaryLine
      itemEditing={itemEditing}
    />
  </div>
);

export const AttendeeDetailNotesPanel = ({
  data,
}: {
  data: AttendeeDetailData;
}) => (
  <div className="mt-6 max-w-230">
    {data.notes.length === 0 ? (
      <section>
        <BlockHeader title="Notes" />
        <EmptyState label="No notes" actionLabel="Add note" />
      </section>
    ) : (
      <Block title="Notes" count={data.notes.length}>
        <div className="p-3.5">
          <div className="grid grid-cols-[26px_1fr] items-start gap-2.5">
            <NoteAvatar initials={data.user.initials} className="size-7" />
            <div className="min-h-10 rounded-lg border border-border-2 bg-muted px-2.5 py-2 text-text-4">
              Add internal note…
            </div>
          </div>
        </div>
        {data.notes[0] ? <NoteItem note={data.notes[0]} /> : null}
      </Block>
    )}
  </div>
);

export const AttendeeDetailHistoryPanel = ({
  data,
}: {
  data: AttendeeDetailData;
}) => (
  <div className="mt-6 max-w-230">
    <Block title="History">
      <AuditTimeline entries={data.history} />
    </Block>
  </div>
);
