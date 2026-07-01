import { useTranslation } from "@runsheet/i18n";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAttendeeAssignItemAction } from "@/modules/attendees/api/use-attendee-assign-item-action";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeeDetail } from "@/modules/attendees/api/use-attendee-detail";
import { useAttendeeDetailItemActions } from "@/modules/attendees/api/use-attendee-detail-item-actions";
import { useAttendeeRemarkAction } from "@/modules/attendees/api/use-attendee-remark-action";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import { ATTENDEES_DETAIL_TO } from "@/modules/attendees/lib/attendee-routes";
import {
  getDefaultCheckInDateId,
  getEventDateMode,
} from "@/modules/attendees/lib/event-date-behavior";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useCheckInActions } from "../api/use-check-in-actions";
import {
  type CheckInRosterFilterInput,
  useCheckInRoster,
} from "../api/use-check-in-roster";
import { useCheckInSessionActivity } from "../api/use-check-in-session-activity";
import {
  buildCheckInDetailData,
  type CheckInDetailData,
} from "../lib/check-in-detail-model";
import { eventDateLabel } from "../lib/check-in-format";
import { toCheckInRow } from "../lib/check-in-row-model";
import type { CheckInSearch } from "../lib/check-in-search";
import { CheckInDetailContent } from "./check-in-detail-content";
import { CheckInDetailSkeleton } from "./check-in-detail-skeleton";
import { CheckInEmptyState } from "./check-in-empty-state";
import { CheckInQueue } from "./check-in-queue";
import { CheckInShell } from "./check-in-shell";

type Props = {
  search: CheckInSearch;
  onSearchChange: (search: CheckInSearch) => void;
  /** Selected attendee's display id (`CRW-123`) from the `{-$attendeeId}` param, or null. */
  selectedDisplayId: string | null;
  /** Navigate the path param to a display id, or null to clear the selection. */
  onSelectAttendee: (displayId: string | null) => void;
};

/**
 * Check-in surface container: resolves the active date, drives the server roster,
 * loads the selected attendee's detail, and wires the check-in / item / remark /
 * assign actions (logging each to the session activity strip). All stable list
 * state lives in the route search; transient UI stays local.
 */
export const CheckInPage = ({
  search,
  onSearchChange,
  selectedDisplayId,
  onSelectAttendee,
}: Props) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const { event, workspaceSlug } = useActiveEvent();
  const permissions = event.permissions;
  const [recentOpen, setRecentOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" focuses search for fast scanning, unless already typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const perms = useMemo(
    () => ({
      view: permissions.includes("checkin.view"),
      perform: permissions.includes("checkin.perform"),
      undo: permissions.includes("checkin.undo"),
      approve: permissions.includes("attendee.approve"),
      issue: permissions.includes("item.issue"),
      approveItems: permissions.includes("item.approve"),
      assign: permissions.includes("item.assign"),
      addRemark: permissions.includes("attendee.remarks.manage"),
      viewRemarks: permissions.includes("attendee.remarks.view"),
      viewRelated: permissions.includes("attendee.related.view"),
      viewItems: permissions.includes("item.view"),
    }),
    [permissions],
  );

  // ── Active operational date ──
  const mode = useMemo(
    () =>
      getEventDateMode(
        event.dates.map((date) => ({ id: date.id, label: date.name ?? "" })),
      ),
    [event.dates],
  );
  const single = mode.type === "single";
  const activeDateId = useMemo(() => {
    if (mode.type === "single") return mode.dateId;
    if (mode.type === "none") return null;
    if (search.date && event.dates.some((date) => date.id === search.date)) {
      return search.date;
    }
    return getDefaultCheckInDateId({
      eventDates: event.dates.map((date) => ({
        id: date.id,
        startsAt: date.startsAt,
        isShowDay: date.isShowDay,
      })),
      now: new Date(),
      timezone: event.timezone,
    });
  }, [mode, search.date, event.dates, event.timezone]);
  const activeDate =
    event.dates.find((date) => date.id === activeDateId) ?? null;
  const activeDateLabel = activeDate
    ? eventDateLabel(activeDate, event.timezone)
    : "";

  // ── Roster ──
  const debouncedQ = useDebouncedValue(search.q.trim(), 250);
  const filter = useMemo<CheckInRosterFilterInput>(
    () => ({
      ...(debouncedQ ? { search: debouncedQ } : {}),
      ...(activeDateId ? { eventDateId: activeDateId } : {}),
    }),
    [debouncedQ, activeDateId],
  );

  const roster = useCheckInRoster({
    eventId: event.id,
    filter,
    pause: !perms.view,
  });
  const rows = useMemo(
    () =>
      roster.edges.map((edge) => toCheckInRow(edge, { activeDateId, single })),
    [roster.edges, activeDateId, single],
  );
  const rowsById = useMemo(
    () => new Map(rows.map((row) => [row.id, row])),
    [rows],
  );
  // ── Selection + detail ──
  // The URL carries the attendee's display id (`CRW-123`); resolve it to the
  // canonical UUID the detail/action queries are keyed on, mirroring the
  // full-page detail route's display-id → UUID → detail two-step.
  const resolved = useAttendeeByDisplayId({
    eventId: event.id,
    value: selectedDisplayId ?? "",
    pause: !selectedDisplayId || !perms.view,
  });
  const resolvedId = resolved.attendee?.id ?? null;
  const detail = useAttendeeDetail({
    attendeeId: resolvedId,
    includeRemarks: perms.viewRemarks,
    includeRelatedAttendees: perms.viewRelated,
    includeAssignedItems: perms.viewItems || perms.assign,
    pause: !resolvedId,
  });
  const attendeeId = resolvedId ?? "";

  const refetchAll = useCallback(() => {
    roster.refetch();
    detail.refetch();
  }, [roster.refetch, detail.refetch]);

  const activity = useCheckInSessionActivity();
  const checkInActions = useCheckInActions({
    eventId: event.id,
    refetch: refetchAll,
  });
  const itemActions = useAttendeeDetailItemActions({
    attendeeId,
    canApprove: perms.approveItems,
    refetch: refetchAll,
  });
  const remarkAction = useAttendeeRemarkAction({
    attendeeId,
    refetch: refetchAll,
  });
  // Stable reference so the assign hook's eligible-items memo (and the detail
  // view-model that depends on it) don't rebuild every render.
  const attendeeEventDateIds = useMemo(
    () => detail.attendee?.eventDates.map((date) => date.id) ?? [],
    [detail.attendee?.eventDates],
  );
  const assignAction = useAttendeeAssignItemAction({
    attendeeId,
    guestlistId: detail.attendee?.guestlist.id ?? "",
    attendeeEventDateIds,
    canAssign: perms.assign,
    refetch: refetchAll,
  });

  const patch = useCallback(
    (next: Partial<CheckInSearch>) => onSearchChange({ ...search, ...next }),
    [onSearchChange, search],
  );

  const detailData = useMemo<CheckInDetailData | null>(() => {
    const record = detail.attendee;
    if (!record) return null;
    return buildCheckInDetailData({
      record,
      event: { dates: event.dates, timezone: event.timezone },
      single,
      activeDateId,
      activeDateLabel,
      rowsById,
      permissions: { canApprove: perms.approve, canIssueItems: perms.issue },
      eligibleItems: assignAction.eligibleItems,
      labels: {
        email: t("events.checkIn.info.email"),
        guestlist: t("events.checkIn.info.guestlist"),
        dates: t("events.checkIn.info.dates"),
        checkboxYes: t("attendees.fields.checkboxYes"),
      },
    });
  }, [
    detail.attendee,
    single,
    activeDateId,
    activeDateLabel,
    event.dates,
    event.timezone,
    rowsById,
    perms.approve,
    perms.issue,
    assignAction.eligibleItems,
    t,
  ]);

  const openDetail = useCallback(() => {
    const record = detail.attendee;
    if (!record) return;
    void navigate({
      to: ATTENDEES_DETAIL_TO,
      params: {
        workspaceSlug,
        eventSlug: event.slug,
        guestlistSlug: record.guestlist.slug,
        attendeeId: record.displayId,
        tab: undefined,
      },
      search: DEFAULT_ATTENDEE_LIST_SEARCH,
    });
  }, [detail.attendee, navigate, workspaceSlug, event.slug]);

  const logActivity = (kind: keyof typeof ACTIVITY_KEY, name: string) =>
    activity.log(kind, t(ACTIVITY_KEY[kind], { name }));

  if (!perms.view) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="font-semibold text-foreground">
          {t("events.checkIn.notAuthorized.title")}
        </p>
        <p className="max-w-md text-sm text-text-3">
          {t("events.checkIn.notAuthorized.description")}
        </p>
      </div>
    );
  }

  // Selected, but the display id resolved to no attendee (bad/stale link) — show
  // the empty state, not an endless skeleton.
  const selectionNotFound =
    selectedDisplayId !== null && !resolved.fetching && resolvedId === null;
  // The loaded record matches the URL's display id — guards against the previous
  // attendee's data lingering (via the id → UUID indirection) while a new
  // selection resolves, which would otherwise flash the old detail.
  const detailReady =
    detailData !== null && detailData.attendee.displayId === selectedDisplayId;
  // Skeleton fills the whole gap between "selected" and "ready" (resolving the
  // id, then loading the record) so the empty state never flashes in between.
  const showDetailSkeleton =
    selectedDisplayId !== null &&
    !detailReady &&
    !selectionNotFound &&
    !detail.error;

  const detailContent =
    detailReady && detailData ? (
      <CheckInDetailContent
        data={detailData}
        permissions={{
          canIssue: perms.issue,
          canAddRemark: perms.addRemark,
          canAssign: perms.assign,
          canApproveItems: perms.approveItems,
          canPerform: perms.perform,
          canUndo: perms.undo,
        }}
        actions={{
          itemsBusy: itemActions.busyGroupKey !== null,
          remarkBusy: remarkAction.busy,
          assignBusy: assignAction.busy,
          actionBusy: checkInActions.busy,
          onApproveAndIssue: (ids) => {
            void itemActions
              .approveAndIssueRecords("check-in", ids)
              .then(
                (ok) => ok && logActivity("issue", detailData.attendee.name),
              );
          },
          onUndoIssue: (ids) => {
            void itemActions
              .undoIssueRecords("check-in", ids)
              .then(
                (ok) =>
                  ok && logActivity("undo-issue", detailData.attendee.name),
              );
          },
          onAddRemark: async (body) => {
            const ok = await remarkAction.createRemark(body);
            if (ok) logActivity("remark", detailData.attendee.name);
            return ok;
          },
          onAssign: assignAction.assign,
          onOpenDetail: openDetail,
          onSelectRelated: onSelectAttendee,
          onCheckIn: () => {
            void checkInActions
              .checkIn(detailData.attendee.id, activeDateId)
              .then(
                (ok) => ok && logActivity("checkin", detailData.attendee.name),
              );
          },
          onUndoCheckIn: () => {
            void checkInActions
              .undoCheckIn(detailData.attendee.id, activeDateId)
              .then(
                (ok) => ok && logActivity("undo", detailData.attendee.name),
              );
          },
          onApproveAndCheckIn: () => {
            void checkInActions
              .approveAndCheckIn(detailData.attendee.id, activeDateId)
              .then(
                (ok) => ok && logActivity("checkin", detailData.attendee.name),
              );
          },
        }}
      />
    ) : showDetailSkeleton ? (
      <CheckInDetailSkeleton />
    ) : (
      <CheckInEmptyState />
    );

  return (
    <CheckInShell
      detailActive={selectedDisplayId !== null}
      onBack={() => onSelectAttendee(null)}
      queue={
        <CheckInQueue
          single={single}
          eventName={event.name}
          dates={event.dates.map((date) => ({
            id: date.id,
            name: date.name,
            startsAt: date.startsAt,
            isShowDay: date.isShowDay,
          }))}
          activeDateId={activeDateId}
          activeDateLabel={activeDateLabel}
          timezone={event.timezone}
          search={search}
          onPatch={patch}
          facets={roster.facets}
          rows={rows}
          selectedId={selectedDisplayId}
          onSelectAttendee={onSelectAttendee}
          hasNextPage={roster.hasNextPage}
          loadingMore={roster.loadingMore}
          onLoadMore={roster.loadMore}
          fetching={roster.fetching}
          activity={activity.entries}
          recentOpen={recentOpen}
          onToggleRecent={() => setRecentOpen((open) => !open)}
          searchRef={searchRef}
        />
      }
      detail={detailContent}
    />
  );
};

const useDebouncedValue = <T,>(value: T, delayMs: number): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(handle);
  }, [value, delayMs]);
  return debounced;
};

const ACTIVITY_KEY = {
  checkin: "events.checkIn.recentActivity.checkedIn",
  undo: "events.checkIn.recentActivity.undone",
  issue: "events.checkIn.recentActivity.issued",
  "undo-issue": "events.checkIn.recentActivity.undoIssue",
  remark: "events.checkIn.recentActivity.remark",
} as const;
