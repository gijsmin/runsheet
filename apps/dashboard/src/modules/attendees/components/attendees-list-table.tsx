import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import {
  StatusCircle,
  type AttendeeStatus as StatusCircleStatus,
} from "@runsheet/ui/components/data-display/status-circle";
import type {
  DataTableColumnDef,
  DataTableGroupTone,
} from "@runsheet/ui/data-table";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { useMemo } from "react";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import type { AttendeeListRow } from "@/modules/attendees/api/use-attendees-list";
import {
  type AttendeeRowItemBadge,
  formatAttendeeRowTimestamp,
  getAttendeeRowItemBadges,
} from "@/modules/attendees/lib/attendee-list-row-presentation";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

/** Stable per-row key for the virtualizer (real attendee id, never an index). */
export const getAttendeeListRowId = (row: AttendeeListRow): string => row.id;

/** Maps the stored `AttendeeStatus` to the StatusCircle's lifecycle slice. */
const STATUS_CIRCLE: Record<AttendeeStatusGroup, StatusCircleStatus> = {
  PENDING: "pending",
  APPROVED: "approved",
  DECLINED: "declined",
};

/** Status-tinted group-header accent per rendered status. */
const STATUS_TONE: Record<AttendeeStatusGroup, DataTableGroupTone> = {
  PENDING: "warning",
  APPROVED: "success",
  DECLINED: "danger",
};

/** i18n key per rendered status; copy stays out of `@runsheet/ui`. */
const STATUS_LABEL_KEY = {
  PENDING: "attendees.status.pending",
  APPROVED: "attendees.status.approved",
  DECLINED: "attendees.status.declined",
} as const;

export const getAttendeeStatusTone = (
  status: AttendeeStatusGroup,
): DataTableGroupTone => STATUS_TONE[status];

export const getAttendeeStatusCircleStatus = (
  status: AttendeeStatusGroup,
): StatusCircleStatus => STATUS_CIRCLE[status];

/** Translated label for a status group key. */
export const useAttendeeStatusLabel = () => {
  const t = useTranslation();
  return (status: AttendeeStatusGroup): string => t(STATUS_LABEL_KEY[status]);
};

/**
 * Viewport at/above which the attendee list shows the wide layout (name floor +
 * the secondary guestlist column). Below it the list runs in a narrow layout so
 * status + display ID + a truncating name fit a phone without page overflow.
 * Matches Tailwind's `sm` breakpoint (640px). The attendee list reuses the
 * generic DataTable's grid renderer on every width (no `mobileRow`), so the
 * adaptation lives in the column set rather than a separate mobile row.
 */
const ATTENDEE_TABLE_WIDE_QUERY = "(min-width: 640px)";

/**
 * Column config for the attendee list. The DataTable stays domain-agnostic; this
 * supplies one attendee-specific operational row composition: display ID,
 * lifecycle circle, initials, identity metadata, assigned-item chips, and
 * timestamp. Lifecycle status renders via `StatusCircle` (pending/approved/
 * declined only — never issued/checked-in).
 *
 * Responsive: the generic grid floors its row min-width at the sum of column
 * min-tracks, so a 12rem name floor + a guestlist column overflow a phone.
 * Below `sm` the name column drops to `minmax(0,1fr)` (truncates instead of
 * forcing width) and the secondary guestlist column is omitted entirely, so the
 * surface fits 320/375/414 with no horizontal page scroll. Desktop (`sm+`) keeps
 * the original widths and the guestlist column, so that layout is unchanged.
 */
export const useAttendeesTableColumns = (
  /** Compact rendering for the narrow 440px queue (detail pane open): drops the
   *  display ID so name + status + badges fit. */
  dense = false,
): DataTableColumnDef<AttendeeListRow>[] => {
  const t = useTranslation();
  const statusLabel = useAttendeeStatusLabel();
  const isWide = useMediaQuery(ATTENDEE_TABLE_WIDE_QUERY);

  return useMemo(
    () => [
      {
        id: "attendee",
        header: t("attendees.table.attendee"),
        width: "minmax(0,1fr)",
        cellClassName: "w-full",
        cell: ({ row }) => (
          <AttendeeOperationalRow
            row={row}
            isWide={isWide}
            dense={dense}
            statusLabel={statusLabel}
            itemQuantityLabel={(count, name) =>
              t("attendees.list.rowItemQuantity", { count, name })
            }
            overflowLabel={(count) =>
              t("attendees.list.rowItemOverflow", { count })
            }
          />
        ),
      },
    ],
    [dense, isWide, statusLabel, t],
  );
};

const AttendeeOperationalRow = ({
  row,
  isWide,
  dense,
  statusLabel,
  itemQuantityLabel,
  overflowLabel,
}: {
  row: AttendeeListRow;
  isWide: boolean;
  dense: boolean;
  statusLabel: (status: AttendeeStatusGroup) => string;
  itemQuantityLabel: (count: number, name: string) => string;
  overflowLabel: (count: number) => string;
}) => {
  const status = row.status as AttendeeStatusGroup;
  const timestamp = formatAttendeeRowTimestamp(row.createdAt);
  const { badges, overflowCount } = getAttendeeRowItemBadges(
    row.assignedItems ?? [],
    isWide ? 3 : 1,
  );

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className="size-4 shrink-0 rounded border border-border-2 bg-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]"
      />
      {dense ? null : (
        <span className="w-[4.4rem] shrink-0 font-mono text-[11px] text-text-3 tabular-nums">
          {row.displayId}
        </span>
      )}
      <StatusCircle
        status={getAttendeeStatusCircleStatus(status)}
        title={statusLabel(status)}
        className="shrink-0"
      />
      <SeededAvatar
        name={row.name}
        seed={row.id}
        className="size-[22px] shrink-0 text-[9px]"
      />
      <div className="flex min-w-0 flex-1 items-baseline gap-2">
        <span className="truncate font-medium text-[13px] text-foreground leading-5">
          {row.name}
        </span>
        <AttendeeRowMetadata guestlist={row.guestlist} />
      </div>
      <div className="hidden max-w-[15rem] shrink-0 items-center justify-end gap-1.5 sm:flex">
        {badges.map((badge) => (
          <AttendeeItemChip
            key={badge.key}
            badge={badge}
            label={
              badge.count > 1
                ? itemQuantityLabel(badge.count, badge.label)
                : badge.label
            }
          />
        ))}
        {overflowCount > 0 ? (
          <span className="rounded-full border border-border-1 bg-surface-2 px-2 py-0.5 font-medium text-[11px] text-text-2">
            {overflowLabel(overflowCount)}
          </span>
        ) : null}
      </div>
      {timestamp ? (
        <time
          dateTime={row.createdAt}
          className="hidden w-12 shrink-0 text-right font-mono text-[11px] text-text-3 tabular-nums lg:block"
        >
          {timestamp}
        </time>
      ) : null}
    </div>
  );
};

const AttendeeRowMetadata = ({
  guestlist,
}: {
  guestlist: AttendeeListRow["guestlist"];
}) => (
  <span className="hidden min-w-0 items-center gap-1.5 text-[12px] text-text-3 sm:flex">
    <span
      aria-hidden="true"
      className="size-1.5 shrink-0 rounded-full"
      style={{ backgroundColor: guestlist.color ?? "var(--brand)" }}
    />
    <span className="max-w-32 truncate">{guestlist.name}</span>
  </span>
);

const AttendeeItemChip = ({
  badge,
  label,
}: {
  badge: AttendeeRowItemBadge;
  label: string;
}) => {
  const color = badge.color ?? "var(--brand)";
  return (
    <span
      className="inline-flex min-w-0 max-w-[8rem] items-center rounded-full border px-2 py-0.5 font-medium text-[11px]"
      style={{
        backgroundColor: `color-mix(in oklab, ${color} 12%, transparent)`,
        borderColor: `color-mix(in oklab, ${color} 22%, transparent)`,
        color: `color-mix(in oklab, ${color} 62%, var(--foreground))`,
      }}
    >
      <span className="truncate">{label}</span>
    </span>
  );
};

/** Resolves a list-load error to a safe, translated description string. */
export const getAttendeesErrorDescription = (
  error: unknown,
  t: ReturnType<typeof useTranslation>,
): string => {
  const appError = coerceAppError(error);
  return appError
    ? t(getSafeAppErrorMessageKey(appError))
    : t("attendees.list.errorDescription");
};
