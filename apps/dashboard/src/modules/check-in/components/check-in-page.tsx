import { useTranslation } from "@runsheet/i18n";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  canApproveAttendee,
  canApproveItems,
  canAssignItems,
  canIssueItems,
  canManageAttendeeRemarks,
  canPerformCheckIn,
  canUndoCheckIn,
  canViewAttendeeRemarks,
  canViewCheckIn,
  canViewItems,
  canViewRelated,
} from "@/lib/permissions";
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
import { eventDateLabel } from "../lib/check-in-format";
import { buildCheckInItems } from "../lib/check-in-items";
import { toCheckInRow } from "../lib/check-in-row-model";
import {
  type CheckInSearch,
  segmentToCheckInState,
} from "../lib/check-in-search";
import { deriveCheckInState } from "../lib/check-in-status";
import {
  CheckInDetailContent,
  type CheckInDetailData,
} from "./check-in-detail-content";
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
      view: canViewCheckIn(permissions),
      perform: canPerformCheckIn(permissions),
      undo: canUndoCheckIn(permissions),
      approve: canApproveAttendee(permissions),
      issue: canIssueItems(permissions),
      approveItems: canApproveItems(permissions),
      assign: canAssignItems(permissions),
      addRemark: canManageAttendeeRemarks(permissions),
      viewRemarks: canViewAttendeeRemarks(permissions),
      viewRelated: canViewRelated(permissions),
      viewItems: canViewItems(permissions),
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
  const filter = useMemo<CheckInRosterFilterInput>(() => {
    const checkInState = segmentToCheckInState(search.segment);
    return {
      ...(debouncedQ ? { search: debouncedQ } : {}),
      ...(activeDateId ? { eventDateId: activeDateId } : {}),
      ...(checkInState ? { checkInState } : {}),
    };
  }, [debouncedQ, search.segment, activeDateId]);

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
    const attending = single
      ? true
      : record.eventDates.some((date) => date.id === activeDateId);
    const items = buildCheckInItems(record.assignedItems ?? [], {
      activeDateId,
      single,
    });
    // Each date is checked in independently — the detail reflects the check-in
    // for the active operational date (null = the date-less check-in).
    const activeDateCheckIn =
      (record.checkIns ?? []).find(
        (checkIn) => (checkIn.eventDate?.id ?? null) === activeDateId,
      ) ?? null;
    const detailState = deriveCheckInState({
      status: record.status,
      checkedIn: activeDateCheckIn !== null,
      checkedInAt: activeDateCheckIn?.checkedInAt ?? null,
      attendingActiveDate: attending,
      single,
      issuableCount: items.issuableTotal,
      permissions: { canApprove: perms.approve, canIssueItems: perms.issue },
    });
    const issued = items.rows.reduce((sum, row) => sum + row.issued, 0);
    const assigned = items.rows.reduce((sum, row) => sum + row.assigned, 0);

    return {
      attendee: {
        id: record.id,
        name: record.name,
        displayId: record.displayId,
        guestlistName: record.guestlist.name,
        guestlistColor: record.guestlist.color,
        status: record.status,
      },
      detail: detailState,
      single,
      activeDateId,
      activeDateLabel,
      timezone: event.timezone,
      dateCards: single
        ? []
        : event.dates.map((date) => ({
            id: date.id,
            label: eventDateLabel(date, event.timezone),
            attending: record.eventDates.some((d) => d.id === date.id),
            checkedInAt:
              (record.checkIns ?? []).find(
                (checkIn) => checkIn.eventDate?.id === date.id,
              )?.checkedInAt ?? null,
            isActive: date.id === activeDateId,
          })),
      items,
      remarks: (record.remarks ?? []).map((remark) => ({
        id: remark.id,
        author: authorName(remark.createdBy),
        role: remark.createdByTitle ?? null,
        time: eventDateLabel(
          { name: null, startsAt: remark.createdAt },
          event.timezone,
        ),
        body: remark.body,
      })),
      related: (record.relatedAttendees ?? []).map((link) => {
        const row = rowsById.get(link.attendee.id);
        return {
          id: link.attendee.id,
          name: link.attendee.name,
          guestlistName: link.attendee.guestlist.name,
          displayId: link.attendee.displayId,
          checkedIn: row?.checkedIn ?? false,
          checkedInAt: row?.checkedInAt ?? null,
          attendingActiveDate: row?.attendingActiveDate ?? true,
        };
      }),
      info: {
        fields: [
          { label: t("events.checkIn.info.email"), value: record.email ?? "" },
          {
            label: t("events.checkIn.info.guestlist"),
            value: record.guestlist.name,
          },
          ...(single
            ? []
            : [
                {
                  label: t("events.checkIn.info.dates"),
                  value: record.eventDates
                    .map((date) => eventDateLabel(date, event.timezone))
                    .join(", "),
                },
              ]),
        ],
        overflowFields: (record.customFieldValues ?? []).map((field) => ({
          label: field.customField.label,
          value: formatFieldValue(
            field.value,
            t("attendees.fields.checkboxYes"),
          ),
        })),
      },
      counts: {
        issued,
        assigned,
        remarkCount: (record.remarks ?? []).length,
        relatedCount: (record.relatedAttendees ?? []).length,
      },
      eligibleItems: assignAction.eligibleItems,
    };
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
          onIssue: (ids) => {
            void itemActions
              .issueRecords("check-in", ids)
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
          onIssueAll: () => {
            void itemActions
              .issueRecords("check-in", detailData.items.issuableRecordIds)
              .then(
                (ok) => ok && logActivity("issue", detailData.attendee.name),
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

const authorName = (
  createdBy: { firstName?: string | null; lastName?: string | null } | null,
): string => {
  const name = [createdBy?.firstName, createdBy?.lastName]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(" ")
    .trim();
  return name || "Team";
};

const formatFieldValue = (value: unknown, checkboxYes: string): string => {
  if (value == null) return "";
  if (Array.isArray(value)) return value.join(", ");
  // Mirror the attendees surface: a checked box reads as the label, unchecked is blank.
  if (typeof value === "boolean") return value ? checkboxYes : "";
  return String(value);
};

const ACTIVITY_KEY = {
  checkin: "events.checkIn.recentActivity.checkedIn",
  undo: "events.checkIn.recentActivity.undone",
  issue: "events.checkIn.recentActivity.issued",
  "undo-issue": "events.checkIn.recentActivity.undoIssue",
  remark: "events.checkIn.recentActivity.remark",
} as const;
