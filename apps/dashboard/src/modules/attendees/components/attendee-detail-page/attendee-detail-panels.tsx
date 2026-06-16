import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "@runsheet/ui/motion/react";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  LockIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  UserPlusIcon,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { ActivityCompactList } from "@/modules/activity/components/activity-compact-list";
import { ActivityTimeline } from "@/modules/activity/components/activity-timeline";
import { groupActivityByPeriod } from "@/modules/activity/lib/activity-grouping";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  itemsCountLabel,
  unitsCountLabel,
} from "@/modules/attendees/lib/attendee-detail-item-counts";
import { mergeAssignableItemRows } from "@/modules/attendees/lib/item-assignment/detail-item-assignment";
import { AllocationCellPopover } from "@/modules/attendees/components/item-assignment/allocation-cell-popover";
import {
  AssignedItemsAllocationTable,
  type ItemAssignmentTableLabels,
} from "@/modules/attendees/components/item-assignment/item-assignment-table";
import { buildAssignedItemsAllocationMatrix } from "@/modules/attendees/lib/item-assignment/allocation-matrix";
import {
  cellKey,
  type ItemAssignmentRow,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";
import {
  hasMoreHistory,
  hasMoreNotes,
  latestHistory,
  latestNotes,
} from "@/modules/attendees/lib/attendee-detail-overview";
import type {
  AttendeeDetailAssigning,
  AttendeeDetailHistoryPaging,
  AttendeeDetailRelatedEditing,
} from "./attendee-detail-actions";
import {
  BlockHeader,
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
  Note,
} from "./attendee-detail-view-model";
import { AttendeeItemsMatrixRowMenu } from "./attendee-items-matrix-row-menu";
import { AttendeeOverviewAssignedGroups } from "./attendee-overview-assigned-groups";
import { EditableDetailRow } from "./editable-detail-row";

/** The attendee feed is already scoped, so actor→member links are unused. */
const EMPTY_ACTOR_OPTIONS = new Map();

const STATUS_DOT: Record<LifecycleTone, string> = {
  pending: "bg-status-yellow",
  approved: "bg-status-green",
  declined: "bg-status-red",
  issued: "bg-foreground",
};

/** Assigned-items "Assign item" button (header + empty state share this). */
const AssignItemButton = ({
  onAssign,
}: {
  onAssign?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  return (
    <Button size="xs" variant="outline" onClick={onAssign}>
      <PlusIcon className="size-3" aria-hidden="true" />
      {t("attendees.items.assignItem")}
    </Button>
  );
};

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
}) => {
  const t = useTranslation();
  const reduceMotion = useReducedMotion();
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title={t("attendees.detail.page.detailsTitle")} />
      <Surface>
        {data.details.map((field) => (
          <DetailRow key={field.key} field={field} editing={editing} />
        ))}
        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              key="overflow"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.16, ease: [0.4, 0, 0.2, 1] }
              }
              className="overflow-hidden"
            >
              {/* The first overflow row loses its [&+&] divider once it is no
                  longer an adjacent sibling of the visible rows, so the wrapper
                  draws that top divider. Border lives here (not on the animating
                  motion.div) to avoid a 1px residual line at height 0. */}
              <div className="border-border-1 border-t">
                {data.detailsOverflow.map((field) => (
                  <DetailRow key={field.key} field={field} editing={editing} />
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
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
              className={cn(
                "size-3.5 text-brand transition-transform motion-reduce:transition-none",
                expanded && "rotate-180",
              )}
            />
            <span>
              {expanded
                ? t("attendees.detail.page.showFewerFields")
                : t("attendees.detail.page.showMoreFields", {
                    count: data.detailsOverflow.length,
                  })}
            </span>
          </Button>
        ) : null}
      </Surface>
    </section>
  );
};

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

/**
 * Overview assigned-items: a read view grouped by the date each item applies to
 * (date groups + a trailing General group). Item-first management lives on the
 * Items tab — a row's "Edit item" jumps there via `onViewAllItems`.
 */
const AssignedItemsSection = ({
  data,
  assigning,
  onViewAllItems,
  itemEditing,
  className,
}: {
  data: AttendeeDetailData;
  assigning?: AttendeeDetailAssigning | undefined;
  /** Opens the Items tab (management surface) from a row's "Edit item". */
  onViewAllItems: () => void;
  itemEditing?: AttendeeDetailItemEditing | undefined;
  className?: string;
}) => {
  const t = useTranslation();
  const groups = data.assignedItems;
  const isEmpty = groups.length === 0;
  // Show the button in Storybook (no context) and when permitted.
  const showAssign = !assigning || assigning.canAssign;
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader
        title={t("attendees.items.sectionTitle")}
        // Distinct item types, not unit copies — see itemsCountLabel.
        count={data.assignedItemsSummary.items || undefined}
        action={
          isEmpty || !showAssign ? undefined : (
            <AssignItemButton onAssign={assigning?.onAssign} />
          )
        }
      />
      {isEmpty ? (
        <EmptyState
          label={t("attendees.detail.page.itemsEmpty")}
          actionLabel={t("attendees.items.assignItem")}
          onAction={showAssign ? assigning?.onAssign : undefined}
        />
      ) : (
        <AttendeeOverviewAssignedGroups
          groups={groups}
          itemEditing={itemEditing}
          onManageItem={onViewAllItems}
        />
      )}
    </section>
  );
};

/**
 * Compact remark row for the Overview "Latest remarks" preview — lighter than the
 * full Remarks-tab card (no role line, no edit affordance, 2-line body clamp).
 */
const RemarkRow = ({ remark }: { remark: Note }) => (
  <div className="grid grid-cols-[24px_1fr] gap-2.5 px-3.5 py-3 [&+&]:border-border-1 [&+&]:border-t">
    <SeededAvatar
      name={remark.author || "—"}
      seed={remark.seed ?? remark.id}
      className="size-6 shrink-0 text-or"
    />
    <div className="min-w-0">
      <div className="flex items-baseline gap-2">
        <span className="truncate font-medium text-foreground text-xxs">
          {remark.author}
        </span>
        <span className="shrink-0 text-or text-text-3">{remark.when}</span>
      </div>
      <p className="mt-0.5 line-clamp-2 text-foreground leading-relaxed">
        {remark.body}
      </p>
    </div>
  </div>
);

const LatestRemarksSection = ({
  data,
  onAddNote,
  onViewAllNotes,
  className,
}: {
  data: AttendeeDetailData;
  onAddNote: () => void;
  onViewAllNotes: () => void;
  className?: string;
}) => {
  const t = useTranslation();
  const remarks = latestNotes(data.notes);
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title={t("attendees.detail.page.latestRemarksTitle")} />
      {data.notes.length === 0 ? (
        <EmptyState
          label={t("attendees.remarks.countNone")}
          actionLabel={t("attendees.remarks.add")}
          onAction={onAddNote}
        />
      ) : (
        <Surface>
          <Button
            type="button"
            variant="ghost"
            onClick={onAddNote}
            // Button base is `border border-transparent`, so `border-border-1`
            // colours all four sides — zero the other three to keep only the
            // bottom divider (matches the DetailsSection toggle pattern).
            className="flex h-auto w-full justify-start gap-2 rounded-none border-border-1 border-x-0 border-t-0 border-b px-3.5 py-3 text-left hover:bg-hover"
          >
            <LockIcon className="size-3.5 text-text-4" aria-hidden="true" />
            <span className="text-text-4 text-xs">
              {t("attendees.detail.page.addRemarkInline")}
            </span>
          </Button>
          {remarks.map((remark) => (
            <RemarkRow key={remark.id} remark={remark} />
          ))}
          {hasMoreNotes(data.notes.length) ? (
            <SecLink onClick={onViewAllNotes}>
              {t("attendees.detail.page.viewAllRemarks")}
            </SecLink>
          ) : null}
        </Surface>
      )}
    </section>
  );
};

const SummarySection = ({
  data,
  className,
}: {
  data: AttendeeDetailData;
  className?: string;
}) => {
  const t = useTranslation();
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title={t("attendees.detail.page.summaryTitle")} />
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
};

const RelatedSection = ({
  data,
  relatedEditing,
  className,
}: {
  data: AttendeeDetailData;
  relatedEditing?: AttendeeDetailRelatedEditing | undefined;
  className?: string;
}) => {
  const t = useTranslation();
  const isEmpty = data.related.length === 0;
  // Show the Add button in Storybook (no context) and when permitted.
  const showAdd = !relatedEditing || relatedEditing.canManage;
  const addButton = (
    <Button size="xs" variant="outline" onClick={relatedEditing?.onAdd}>
      <UserPlusIcon className="size-3" aria-hidden="true" />
      {t("attendees.detail.page.addRelated")}
    </Button>
  );
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader
        title={t("attendees.overview.relatedTitle")}
        count={data.related.length || undefined}
        action={isEmpty || !showAdd ? undefined : addButton}
      />
      {isEmpty ? (
        <EmptyState
          label={t("attendees.related.emptyTitle")}
          actionLabel={t("attendees.detail.page.addRelated")}
          icon="user-plus"
          onAction={showAdd ? relatedEditing?.onAdd : undefined}
        />
      ) : (
        <Surface>
          {data.related.map((related) => (
            <div
              key={related.id}
              className="grid grid-cols-[1fr_auto] items-center gap-2.5 px-3.5 py-2 transition-colors hover:bg-gray-50 dark:hover:bg-hover [&+&]:border-border-1 [&+&]:border-t"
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
              {relatedEditing?.canManage ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 text-text-3 hover:text-foreground"
                        disabled={relatedEditing.busyId === related.id}
                        aria-label={t("attendees.related.manageAria", {
                          name: related.name,
                        })}
                      />
                    }
                  >
                    <MoreHorizontalIcon
                      className="size-3.5"
                      aria-hidden="true"
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => relatedEditing.onEdit(related)}
                    >
                      <PencilIcon className="size-3.5" aria-hidden="true" />
                      {t("attendees.related.edit")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => relatedEditing.onRemove(related)}
                    >
                      <Trash2Icon className="size-3.5" aria-hidden="true" />
                      {t("attendees.related.remove")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <ChevronRightIcon
                  className="size-3.5 text-text-4"
                  aria-hidden
                />
              )}
            </div>
          ))}
        </Surface>
      )}
    </section>
  );
};

const LatestHistorySection = ({
  data,
  historyTotal,
  onViewAllHistory,
  workspaceSlug,
  className,
}: {
  data: AttendeeDetailData;
  /** Server total (drives the "view full history" threshold). */
  historyTotal: number;
  onViewAllHistory: () => void;
  workspaceSlug: string;
  className?: string;
}) => {
  const t = useTranslation();
  const entries = latestHistory(data.history);
  if (entries.length === 0) return null;

  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title={t("attendees.detail.page.latestHistoryTitle")} />
      <Surface>
        {/* Same shared activity rows as the History tab / Workspace Activity,
            at the `compact` density: card-sized rows with an actor-only second
            line. The feed is already scoped to one attendee/event, so the
            per-row attendee + event chips are hidden by the density default. */}
        <ActivityCompactList
          rows={entries}
          workspaceSlug={workspaceSlug}
          density="compact"
        />
        {hasMoreHistory(historyTotal) ? (
          <SecLink onClick={onViewAllHistory}>
            {t("attendees.detail.page.viewFullHistory")}
          </SecLink>
        ) : null}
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
  onViewAllNotes,
  onViewAllHistory,
  historyTotal,
  workspaceSlug,
  assigning,
  relatedEditing,
  editing,
  itemEditing,
}: {
  data: AttendeeDetailData;
  expanded: boolean;
  onToggleFields: () => void;
  onAddNote: () => void;
  /** Jump to the Items tab from the overview's capped "View all items" link. */
  onViewAllItems: () => void;
  onViewAllNotes: () => void;
  onViewAllHistory: () => void;
  historyTotal: number;
  /** Workspace slug for the shared activity rows (links; unused while scoped). */
  workspaceSlug: string;
  assigning?: AttendeeDetailAssigning | undefined;
  relatedEditing?: AttendeeDetailRelatedEditing | undefined;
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
        assigning={assigning}
        onViewAllItems={onViewAllItems}
        itemEditing={itemEditing}
        className="max-lg:order-2"
      />
      <LatestRemarksSection
        data={data}
        onAddNote={onAddNote}
        onViewAllNotes={onViewAllNotes}
        className="max-lg:order-5"
      />
    </div>
    <div className="sticky top-0 flex min-w-0 flex-col gap-6 max-xl:static max-lg:contents">
      <SummarySection data={data} className="max-lg:order-3" />
      <RelatedSection
        data={data}
        relatedEditing={relatedEditing}
        className="max-lg:order-4"
      />
      <LatestHistorySection
        data={data}
        historyTotal={historyTotal}
        onViewAllHistory={onViewAllHistory}
        workspaceSlug={workspaceSlug}
        className="max-lg:order-6"
      />
    </div>
  </div>
);

/**
 * Items tab: the allocation matrix. Rows are every item the attendee can be
 * assigned (plus any already-assigned item missing from the eligible catalog);
 * columns are the EVENT (no-date) column + the attendee's event dates. Each cell
 * shows its total quantity with a compact status underline (green approved /
 * amber pending / blue requested); clicking an available cell opens a popover
 * with the breakdown, a live per-unit "Approved quantity" stepper, and
 * status-scoped actions. A quiet per-row menu handles whole-item actions; the
 * footer assigns a new item. `requested` is modelled but always 0 for live data
 * (no backend source yet) — non-zero only in stories. Read-only viewers (no
 * `item.approve`) get the same matrix + popover breakdown without actions.
 */
export const AttendeeDetailItemsPanel = ({
  data,
  items,
  eventDateOptions,
  eventDateIds,
  itemEditing,
}: {
  data: AttendeeDetailData;
  /** All items the attendee can be assigned (the eligible catalog) — the matrix rows. */
  items: readonly AssignableItemOption[];
  /** Event dates as selector options; the matrix filters these to `eventDateIds`. */
  eventDateOptions: readonly EventDateOption[];
  /** The attendee's attended event date ids — the matrix's date columns. */
  eventDateIds: readonly string[];
  itemEditing?: AttendeeDetailItemEditing | undefined;
}) => {
  const t = useTranslation();
  const [openCellKey, setOpenCellKey] = useState<string | null>(null);
  const [onlyPending, setOnlyPending] = useState(false);

  const groups = data.assignedItems;
  const rows = useMemo(
    () => mergeAssignableItemRows(items, groups),
    [items, groups],
  );
  // Live builder passes no `requestedByCell`, so requested is 0 everywhere.
  const matrix = useMemo(
    () =>
      buildAssignedItemsAllocationMatrix({
        groups,
        items: rows,
        eventDateOptions,
        selectedDateIds: eventDateIds,
      }),
    [groups, rows, eventDateOptions, eventDateIds],
  );

  const groupByItemId = useMemo(
    () => new Map(groups.map((group) => [group.itemId, group])),
    [groups],
  );

  const canManage = itemEditing?.canManage ?? false;
  const canApprove = itemEditing?.canApprove ?? false;
  // One mutation runs at a time; `busyGroupKey` holds whichever control (group,
  // cell, or bulk sentinel) is in flight.
  const busyKey = itemEditing?.busyGroupKey ?? null;

  const rowHasPending = useCallback(
    (row: ItemAssignmentRow) =>
      row.cells.some(
        (cell) =>
          (matrix.cells.get(cellKey(row.itemId, cell.columnKey))?.breakdown
            .pending ?? 0) > 0,
      ),
    [matrix],
  );

  // "Only pending" filters the rows shown by the shell; the full cells map stays.
  const visibleTable = useMemo(
    () =>
      onlyPending
        ? { ...matrix.table, rows: matrix.table.rows.filter(rowHasPending) }
        : matrix.table,
    [matrix.table, onlyPending, rowHasPending],
  );

  const visiblePendingIds = useMemo(() => {
    const ids: string[] = [];
    for (const row of visibleTable.rows) {
      for (const cell of row.cells) {
        const allocationCell = matrix.cells.get(
          cellKey(row.itemId, cell.columnKey),
        );
        if (!allocationCell) continue;
        for (const record of allocationCell.records)
          if (record.status === "PENDING") ids.push(record.id);
      }
    }
    return ids;
  }, [visibleTable, matrix.cells]);

  const labels: ItemAssignmentTableLabels = {
    itemColumn: t("attendees.create.itemColumnLabel"),
    eventColumn: t("attendees.create.eventColumnLabel"),
    eventColumnSub: t("attendees.create.defaultColumnSub"),
    itemDateSpecific: t("attendees.create.itemDateSpecific"),
    showDayTooltip: t("attendees.create.showDayTooltip"),
    eventDateTooltip: t("attendees.create.eventDateTooltip"),
    cellUnavailable: t("attendees.create.cellUnavailable"),
  };

  const { itemCount, unitCount } = matrix.table;
  const { approved, pending, requested } = matrix.statusTotals;
  const itemsLbl = itemsCountLabel(itemCount);
  const unitsLbl = unitsCountLabel(unitCount);
  const itemsText = t(itemsLbl.key, itemsLbl.params);
  const unitsText = t(unitsLbl.key, unitsLbl.params);

  const hasRows = matrix.table.rows.length > 0;
  const emptyLabel =
    canManage && items.length === 0
      ? t("attendees.items.noEligibleItems")
      : t("attendees.detail.page.itemsEmpty");

  return (
    <div className="mt-6">
      <section className="w-full min-w-0">
        <BlockHeader
          title={t("attendees.items.sectionTitle")}
          count={matrix.table.rows.length || undefined}
          action={
            hasRows && unitCount > 0 ? (
              <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5 text-text-3 text-xxs tabular-nums">
                <span>{`${itemsText} · ${unitsText}`}</span>
                <span>
                  {t("attendees.detail.page.itemsStatusSummary", {
                    approved,
                    pending,
                    requested,
                  })}
                </span>
              </div>
            ) : undefined
          }
        />
        {hasRows ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant={onlyPending ? "ghost" : "secondary"}
                  onClick={() => setOnlyPending(false)}
                >
                  {t("attendees.items.allStatuses")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={onlyPending ? "secondary" : "ghost"}
                  onClick={() => setOnlyPending(true)}
                >
                  {t("attendees.items.onlyPending")}
                  <span className="ml-1.5 text-text-3 tabular-nums">
                    {pending}
                  </span>
                </Button>
              </div>
              {canApprove && visiblePendingIds.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busyKey !== null}
                  onClick={() => {
                    void itemEditing?.onApproveRecords(
                      "__visible_pending__",
                      visiblePendingIds,
                    );
                  }}
                >
                  {t("attendees.items.approveVisiblePending")}
                </Button>
              ) : null}
            </div>
            <Surface>
              <div className="overflow-x-auto">
                <AssignedItemsAllocationTable
                  mode="detail"
                  table={visibleTable}
                  labels={labels}
                  cells={matrix.cells}
                  openCellKey={openCellKey}
                  onOpenCellChange={setOpenCellKey}
                  savingCellKey={busyKey}
                  cellAriaLabel={({ row, columnLabel }) =>
                    t("attendees.items.cellAria", {
                      item: row.name,
                      column: columnLabel,
                    })
                  }
                  renderRowAccessory={
                    itemEditing
                      ? (row) => {
                          const group = groupByItemId.get(row.itemId);
                          return group ? (
                            <AttendeeItemsMatrixRowMenu
                              group={group}
                              editing={itemEditing}
                            />
                          ) : null;
                        }
                      : undefined
                  }
                  renderCellPopover={({ cell, row, column, variant }) => (
                    <AllocationCellPopover
                      cell={cell}
                      row={row}
                      column={column}
                      variant={variant}
                      canApprove={canApprove}
                      busy={busyKey === cell.key}
                      onApprove={(ids) => {
                        void itemEditing?.onApproveRecords(cell.key, ids);
                      }}
                      onDecline={(ids) => {
                        void itemEditing?.onDeclineRecords(cell.key, ids);
                      }}
                      onRevoke={(ids) => {
                        void itemEditing?.onRevokeRecords(cell.key, ids);
                      }}
                      onSetApprovedQuantity={(target) =>
                        itemEditing
                          ? itemEditing.onSetApprovedQuantity(cell.key, {
                              itemId: cell.itemId,
                              eventDateId: cell.eventDateId,
                              approvedIds: cell.records
                                .filter(
                                  (record) => record.status === "APPROVED",
                                )
                                .map((record) => record.id),
                              target,
                            })
                          : Promise.resolve(true)
                      }
                      onClose={() => setOpenCellKey(null)}
                    />
                  )}
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-border-1 border-t px-3.5 py-2.5">
                <span className="text-text-3 text-xs tabular-nums">
                  {t("attendees.items.allocatedAcrossItems", {
                    units: unitsText,
                    items: itemsText,
                  })}
                </span>
                {canManage ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => itemEditing?.onAssignItem()}
                  >
                    <PlusIcon className="size-4" aria-hidden="true" />
                    {t("attendees.items.addItem")}
                  </Button>
                ) : null}
              </div>
            </Surface>
          </>
        ) : (
          <Surface>
            <div className="px-3.5 py-6 text-center text-text-3 text-xs">
              {emptyLabel}
            </div>
          </Surface>
        )}
      </section>
    </div>
  );
};

export const AttendeeDetailHistoryPanel = ({
  data,
  historyPaging,
  workspaceSlug,
}: {
  data: AttendeeDetailData;
  historyPaging?: AttendeeDetailHistoryPaging | undefined;
  workspaceSlug: string;
}) => {
  const t = useTranslation();
  return (
    <div className="mt-6">
      {data.history.length === 0 ? (
        <section>
          <BlockHeader title={t("attendees.detail.page.historyTitle")} />
          <Surface>
            <div className="px-3.5 py-6 text-center text-text-3 text-xs">
              {t("attendees.detail.page.historyEmpty")}
            </div>
          </Surface>
        </section>
      ) : (
        <section>
          <BlockHeader title={t("attendees.detail.page.historyTitle")} />
          {/* Same date-grouped activity feed as the Workspace Activity page, at
            the `scoped` density: smaller rows for a feed already scoped to this
            attendee/event (the density default hides the redundant per-row
            attendee + event chips). */}
          <ActivityTimeline
            groups={groupActivityByPeriod(data.history, new Date())}
            actorOptionsById={EMPTY_ACTOR_OPTIONS}
            formatContext={{}}
            workspaceSlug={workspaceSlug}
            density="scoped"
          />
          {historyPaging?.hasNextPage ? (
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={historyPaging.loadingMore}
                onClick={historyPaging.onLoadMore}
              >
                {historyPaging.loadingMore
                  ? t("attendees.detail.page.loadingMore")
                  : t("attendees.activity.loadMore")}
              </Button>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
};
