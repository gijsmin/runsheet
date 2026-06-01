import { useTranslation } from "@runsheet/i18n";
import {
  WorkspacePaneBody,
  WorkspacePaneFooter,
} from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { ArrowRightIcon, LockIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import type { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import type { useAttendeeNoteMutations } from "@/modules/attendees/api/use-attendee-note-mutations";
import type { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import { AttendeeActivityTab } from "@/modules/attendees/components/attendee-activity-tab";
import type {
  AssignItemEligibleItem,
  AssignItemEventDate,
} from "@/modules/attendees/components/attendee-assign-item-dialog";
import { AttendeeAssignedItemsSection } from "@/modules/attendees/components/attendee-assigned-items-section";
import { AttendeeDetailActionsMenu } from "@/modules/attendees/components/attendee-detail-actions-menu";
import { AttendeeDetailHeader } from "@/modules/attendees/components/attendee-detail-header";
import {
  ATTENDEES_DRAWER_TO,
  AttendeeDetailTabs,
} from "@/modules/attendees/components/attendee-detail-tabs";
import { AttendeeNotesTab } from "@/modules/attendees/components/attendee-notes-tab";
import { AttendeeOverviewTab } from "@/modules/attendees/components/attendee-overview-tab";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section";
import { AttendeeTabEmptyState } from "@/modules/attendees/components/attendee-tab-empty-state";
import { formatCustomFieldDisplay } from "@/modules/attendees/lib/attendee-detail-fields";
import { toValueEntries } from "@/modules/attendees/lib/attendee-form-model";
import {
  formatAttendeeRowTimestamp,
  getAttendeeRowItemBadges,
} from "@/modules/attendees/lib/attendee-list-row-presentation";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import { useDrawerOpenFocus } from "@/modules/attendees/lib/drawer-focus";
import type { AttendeeDrawerTab } from "@/modules/attendees/lib/parse-attendee-route";
import type { AttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

type GuestlistOption = { id: string; name: string };

/** Activity-feed slice the Activity tab renders (owned by the pane container). */
export type AttendeeActivityState = {
  rows: readonly AttendeeActivityNode[];
  totalCount: number | null;
  fetching: boolean;
  loadingMore: boolean;
  error: unknown;
  hasNextPage: boolean;
  loadMore: () => void;
  refetch: () => void;
};

export type AttendeeDetailDrawerProps = {
  workspaceSlug: string;
  eventSlug: string;
  /** Guestlist scope slug from the path; keeps in-pane links on the same list. */
  guestlistSlug: string;
  attendee: AttendeeDetailRecord;
  activeTab: AttendeeDrawerTab;
  /** ACTIVE custom fields of the attendee's current guestlist. */
  activeFields: readonly CustomFieldRecord[];
  /** ACTIVE guestlists for the change-guestlist affordance. */
  guestlists: readonly GuestlistOption[];
  permissions: AttendeePermissions;
  /** Archived event ⇒ read-only; the backend stays authoritative. */
  isArchived: boolean;
  /** Event timezone for assigned-item date lines. */
  timezone: string;
  /** Eligible items + dates for the Overview assigned-item picker. */
  eligibleItems: readonly AssignItemEligibleItem[];
  eventDates: readonly AssignItemEventDate[];
  /** Same-event attendees for the Overview related-attendee picker. */
  relatedCandidates: readonly RelatedCandidate[];
  /** Attendee activity feed for the Activity tab (fetched by the container). */
  activity: AttendeeActivityState;
  mutations: ReturnType<typeof useAttendeeMutations>;
  assignedItemMutations: ReturnType<typeof useAssignedItemMutations>;
  noteMutations: ReturnType<typeof useAttendeeNoteMutations>;
  relatedMutations: ReturnType<typeof useRelatedAttendeeMutations>;
  onClose: () => void;
  onChanged: () => void;
};

/**
 * Presentational attendee detail drawer (spec 0029 §UI Notes; USER-DIRECTED
 * REFACTOR — read-first inspection surface). Fully prop-driven (no fetching, no
 * router data) so it is story-able: header (identity + status + an overflow
 * delete menu) + the locked 3-tab strip (Overview / Notes / Activity) + the
 * active tab body + a footer that holds ONLY the approve/decline actions.
 * Overview reads as detail values with per-field inline editing and owns assigned
 * items + related attendees; Notes is add/edit/soft-delete; Activity renders the
 * feed. The matching `AttendeeDetailPane` container owns the detail hook,
 * guestlist resolution, permissions, sub-record data, and route state.
 */
export const AttendeeDetailDrawer = ({
  workspaceSlug,
  eventSlug,
  guestlistSlug,
  attendee,
  activeTab,
  activeFields,
  guestlists,
  permissions,
  isArchived,
  timezone,
  eligibleItems,
  eventDates,
  relatedCandidates,
  activity,
  mutations,
  assignedItemMutations,
  noteMutations,
  relatedMutations,
  onClose,
  onChanged,
}: AttendeeDetailDrawerProps) => {
  const status = attendee.status as AttendeeStatusGroup;
  const canDelete = permissions.canDelete && !isArchived;
  const canChangeGuestlist = permissions.canChangeGuestlist && !isArchived;
  // Assigned-item credentials + a related link shown as pills in the header.
  const headerItemBadges = getAttendeeRowItemBadges(
    attendee.assignedItems,
    4,
  ).badges;
  const headerRelatedLabel =
    attendee.relatedAttendees[0]?.attendee.name ?? null;
  const t = useTranslation();
  // Role/company value for the header subtitle (CONFIRMED PRODUCT DECISION).
  const subtitleDetail = getAttendeeSubtitleDetail(attendee.customFieldValues, {
    checkboxYes: t("attendees.fields.checkboxYes"),
    multiSelectSeparator: t("attendees.overview.multiSelectSeparator"),
  });
  // Footer summary (design `DetailActionBar`): pending-item count + submitted date.
  const pendingItemCount = attendee.assignedItems.filter(
    (item) => item.status === "PENDING",
  ).length;
  const submittedDate = formatAttendeeRowTimestamp(attendee.createdAt);
  const decisionSummary =
    pendingItemCount > 0
      ? t("attendees.actionBar.summaryPending", {
          count: pendingItemCount,
          date: submittedDate,
        })
      : t("attendees.actionBar.summarySubmitted", { date: submittedDate });
  // Overview shows a 3-row recent-activity preview with a "View all" link to the
  // Activity tab; hidden without `attendee.activity.view`.
  const activityPreview =
    permissions.canViewActivity && activity.rows.length > 0
      ? {
          workspaceSlug,
          rows: activity.rows.slice(0, 3),
          viewAll: (
            <DrawerTabLink
              active={false}
              to={ATTENDEES_DRAWER_TO}
              params={{
                workspaceSlug,
                eventSlug,
                drawerSegment: guestlistSlug,
                drawerDetailSegment: attendee.displayId,
                drawerTabSegment: "activity",
              }}
              search={(current) => ({
                search: current.search ?? DEFAULT_ATTENDEE_LIST_SEARCH.search,
                status: current.status ?? DEFAULT_ATTENDEE_LIST_SEARCH.status,
              })}
              className="border-b-0 px-0 py-0 font-medium text-[11.5px] text-brand-soft-fg hover:text-brand"
            >
              {t("attendees.overview.viewAllActivity")}
            </DrawerTabLink>
          ),
        }
      : undefined;
  // Move focus into the drawer and trap Tab navigation while it is open (spec
  // 0029 §UI Notes a11y). Focus return to the row lives in the list container.
  const paneRef = useDrawerOpenFocus<HTMLDivElement>(attendee.id);

  return (
    <div
      ref={paneRef}
      tabIndex={-1}
      className="flex min-h-0 flex-1 flex-col outline-none"
    >
      <AttendeeDetailHeader
        name={attendee.name}
        email={attendee.email ?? null}
        displayId={attendee.displayId}
        attendeeId={attendee.id}
        guestlistName={attendee.guestlist.name}
        subtitleDetail={subtitleDetail}
        status={status}
        itemBadges={headerItemBadges}
        relatedLabel={headerRelatedLabel}
        canEdit={permissions.canUpdate && !isArchived}
        onSaveName={(name) =>
          mutations.updateAttendee(attendee.id, { name }).then((result) => {
            onChanged();
            return result;
          })
        }
        onSaveEmail={(email) =>
          mutations.updateAttendee(attendee.id, { email }).then((result) => {
            onChanged();
            return result;
          })
        }
        actions={
          <AttendeeDetailActionsMenu
            attendeeName={attendee.name}
            attendeeEmail={attendee.email ?? null}
            seed={attendee.id}
            canDelete={canDelete}
            canChangeGuestlist={canChangeGuestlist}
            guestlists={guestlists}
            currentGuestlistId={attendee.guestlist.id}
            deleteAttendee={() => mutations.deleteAttendee(attendee.id)}
            changeGuestlist={(guestlistId) =>
              mutations.changeAttendeeGuestlist(attendee.id, guestlistId)
            }
            onDeleted={onChanged}
            onChanged={onChanged}
          />
        }
        onClose={onClose}
      />
      <AttendeeDetailTabs
        workspaceSlug={workspaceSlug}
        eventSlug={eventSlug}
        guestlistSlug={guestlistSlug}
        attendeeDisplayId={attendee.displayId}
        activeTab={activeTab}
        counts={{
          items: permissions.canViewAssignedItems
            ? attendee.assignedItems.length
            : null,
          notes: permissions.canViewNotes ? attendee.notes.length : null,
          activity: permissions.canViewActivity ? activity.totalCount : null,
        }}
      />
      {activeTab === "overview" ? (
        <AttendeeOverviewTab
          workspaceSlug={workspaceSlug}
          eventSlug={eventSlug}
          attendee={attendee}
          activeFields={activeFields}
          relatedCandidates={relatedCandidates}
          eligibleItems={eligibleItems}
          eventDates={eventDates}
          timezone={timezone}
          permissions={permissions}
          isArchived={isArchived}
          mutations={mutations}
          assignedItemMutations={assignedItemMutations}
          relatedMutations={relatedMutations}
          activityPreview={activityPreview}
          onChanged={onChanged}
        />
      ) : null}
      {activeTab === "items" ? (
        permissions.canViewAssignedItems ? (
          <WorkspacePaneBody>
            <AttendeeAssignedItemsSection
              assignedItems={attendee.assignedItems}
              eligibleItems={eligibleItems}
              eventDates={eventDates}
              timezone={timezone}
              canAssign={permissions.canAssignItems && !isArchived}
              assignItem={(input) =>
                assignedItemMutations.assignItem(attendee.id, input)
              }
              removeAssignedItem={assignedItemMutations.removeAssignedItem}
              onChanged={onChanged}
            />
          </WorkspacePaneBody>
        ) : (
          <AttendeeItemsAccessLimited />
        )
      ) : null}
      {activeTab === "notes" ? (
        permissions.canViewNotes ? (
          <AttendeeNotesTab
            notes={attendee.notes}
            canManage={permissions.canManageNotes && !isArchived}
            addNote={(body) =>
              noteMutations.addAttendeeNote(attendee.id, { body })
            }
            updateNote={(noteId, body) =>
              noteMutations.updateAttendeeNote(noteId, { body })
            }
            deleteNote={noteMutations.deleteAttendeeNote}
            onChanged={onChanged}
          />
        ) : (
          <AttendeeNotesAccessLimited />
        )
      ) : null}
      {activeTab === "activity" ? (
        permissions.canViewActivity ? (
          <AttendeeActivityTab
            workspaceSlug={workspaceSlug}
            rows={activity.rows}
            fetching={activity.fetching}
            loadingMore={activity.loadingMore}
            error={activity.error}
            hasNextPage={activity.hasNextPage}
            onLoadMore={activity.loadMore}
            onRetry={activity.refetch}
          />
        ) : (
          <AttendeeActivityAccessLimited />
        )
      ) : null}
      <AttendeeDecisionBar
        status={status}
        permissions={permissions}
        isArchived={isArchived}
        summary={decisionSummary}
        approve={() => mutations.approveAttendee(attendee.id)}
        decline={() => mutations.declineAttendee(attendee.id)}
        onChanged={onChanged}
      />
    </div>
  );
};

/** Matches the custom field whose value seeds the header subtitle (role/company). */
const SUBTITLE_DETAIL_LABEL = /role|title|company/i;

/**
 * Resolves the header subtitle's middle segment (CONFIRMED PRODUCT DECISION):
 * the FIRST custom-field value whose field label looks like a role/title/company
 * and renders to a non-empty string, else `null`. The stored value is formatted
 * the same way the DETAILS grid renders text/select fields (option labels win).
 */
const getAttendeeSubtitleDetail = (
  customFieldValues: AttendeeDetailRecord["customFieldValues"],
  labels: { checkboxYes: string; multiSelectSeparator: string },
): string | null => {
  const valueById = new Map(
    toValueEntries(customFieldValues).map((entry) => [
      entry.customFieldId,
      entry.value,
    ]),
  );
  for (const entry of customFieldValues) {
    const field = entry.customField;
    if (!SUBTITLE_DETAIL_LABEL.test(field.label)) continue;
    const display = formatCustomFieldDisplay(
      field,
      valueById.get(field.id) ?? null,
      labels,
    );
    if (display.length > 0) return display;
  }
  return null;
};

/**
 * Footer decision belt (design `DetailActionBar`): a lifecycle status summary
 * plus the approve/decline actions, each gated by `attendee.approve` /
 * `attendee.decline` (spec 0029 §Permissions; idempotency is server-side).
 * Read-only on an archived event. Detail-field edits autosave inline (no save bar
 * here). Issuing/allocation/check-in affordances are out of scope for 0029.
 */
const AttendeeDecisionBar = ({
  status,
  permissions,
  isArchived,
  summary,
  approve,
  decline,
  onChanged,
}: {
  status: AttendeeStatusGroup;
  permissions: AttendeePermissions;
  isArchived: boolean;
  /** Left-aligned lifecycle summary (e.g. "3 items pending review · Submitted Jun 14"). */
  summary: string;
  approve: () => Promise<unknown>;
  decline: () => Promise<unknown>;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const [busy, setBusy] = useState(false);

  const canApprove = permissions.canApprove && !isArchived;
  const canDecline = permissions.canDecline && !isArchived;
  const canDecide = canApprove || canDecline;
  const archivedReadOnly =
    isArchived && (permissions.canApprove || permissions.canDecline);

  // Nothing to show at all: no decision affordance and no read-only note.
  if (!canDecide && !archivedReadOnly) {
    return null;
  }

  const run = (action: () => Promise<unknown>, successMessage: string) => {
    setBusy(true);
    void action()
      .then(() => {
        toast.success(successMessage);
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.actionBar.actionError"));
      })
      .finally(() => setBusy(false));
  };

  return (
    <WorkspacePaneFooter className="justify-between gap-2 px-4 py-2.5">
      <span className="hidden min-w-0 flex-1 truncate text-[11.5px] text-text-3 sm:block">
        {archivedReadOnly && !canDecide
          ? t("attendees.actionBar.readOnly")
          : summary}
      </span>
      <div className="flex w-full items-center gap-2 sm:w-auto sm:justify-end">
        {canDecide ? (
          // "Request changes" is not a 0029 action: shown to match the design
          // action bar but disabled (no backend behavior).
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled
            className="h-8 px-3 text-text-2"
          >
            {t("attendees.actionBar.requestChanges")}
          </Button>
        ) : null}
        {canDecline ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || status === "DECLINED"}
            className="h-8 flex-1 border-destructive/25 bg-destructive/5 px-4 text-destructive hover:bg-destructive/10 sm:flex-none"
            onClick={() =>
              run(decline, t("attendees.actionBar.declineSuccess"))
            }
          >
            {t("attendees.actionBar.decline")}
          </Button>
        ) : null}
        {canApprove ? (
          <Button
            type="button"
            size="sm"
            aria-label={t("attendees.actionBar.approveAttendee")}
            disabled={busy || status === "APPROVED"}
            className="h-8 flex-1 px-4 sm:flex-none"
            onClick={() =>
              run(approve, t("attendees.actionBar.approveSuccess"))
            }
          >
            {t("attendees.actionBar.approve")}
            <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </WorkspacePaneFooter>
  );
};

/**
 * Activity-tab body shown when the viewer lacks the activity permissions
 * (`event.activity.view` + `attendee.activity.view`). The tab stays route-
 * addressable (locked Task 01 tab set), but the feed is not fetched; the
 * backend stays authoritative.
 */
const AttendeeActivityAccessLimited = () => {
  const t = useTranslation();
  return (
    <WorkspacePaneBody>
      <AttendeeTabEmptyState
        icon={<LockIcon aria-hidden="true" />}
        title={t("attendees.activity.accessLimitedTitle")}
        description={t("attendees.activity.accessLimitedDescription")}
      />
    </WorkspacePaneBody>
  );
};

const AttendeeNotesAccessLimited = () => {
  const t = useTranslation();
  return (
    <WorkspacePaneBody>
      <AttendeeTabEmptyState
        icon={<LockIcon aria-hidden="true" />}
        title={t("attendees.notes.accessLimitedTitle")}
        description={t("attendees.notes.accessLimitedDescription")}
      />
    </WorkspacePaneBody>
  );
};

const AttendeeItemsAccessLimited = () => {
  const t = useTranslation();
  return (
    <WorkspacePaneBody>
      <AttendeeTabEmptyState
        icon={<LockIcon aria-hidden="true" />}
        title={t("attendees.items.accessLimitedTitle")}
        description={t("attendees.items.accessLimitedDescription")}
      />
    </WorkspacePaneBody>
  );
};
