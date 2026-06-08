import { useTranslation } from "@runsheet/i18n";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import { AttendeeDetailActionsMenu } from "@/modules/attendees/components/attendee-detail-actions-menu";
import { AttendeeDecisionBar } from "@/modules/attendees/components/attendee-detail-drawer/decision-bar";
import { AttendeeDetailTabContent } from "@/modules/attendees/components/attendee-detail-drawer/tab-content";
import type { AttendeeDetailDrawerProps } from "@/modules/attendees/components/attendee-detail-drawer/types";
import { AttendeeDetailHeader } from "@/modules/attendees/components/attendee-detail-header";
import {
  ATTENDEES_DRAWER_TO,
  AttendeeDetailTabs,
} from "@/modules/attendees/components/attendee-detail-tabs";
import { toGroupableAssignedItems } from "@/modules/attendees/lib/assigned-items-display";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import { planAttendeeApproval } from "@/modules/attendees/lib/attendee-approval";
import { formatAttendeeRowTimestamp } from "@/modules/attendees/lib/attendee-list-row-presentation";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import { getAttendeeSubtitleDetail } from "@/modules/attendees/lib/attendee-subtitle-detail";
import { useDrawerOpenFocus } from "@/modules/attendees/lib/drawer-focus";
import { isRenderedStatus } from "@/modules/attendees/lib/status-groups";

export type { AttendeeDetailDrawerProps } from "@/modules/attendees/components/attendee-detail-drawer/types";

/**
 * Presentational attendee detail drawer for the read-first inspection surface.
 * The matching pane container owns fetching, permissions, sub-record data, and
 * route state.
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
  remarkMutations,
  relatedMutations,
  onClose,
  onChanged,
}: AttendeeDetailDrawerProps) => {
  const t = useTranslation();
  const status = isRenderedStatus(attendee.status)
    ? attendee.status
    : "PENDING";
  const canDelete = permissions.canDelete && !isArchived;
  const canChangeGuestlist = permissions.canChangeGuestlist && !isArchived;
  const headerRelatedLabel =
    attendee.relatedAttendees[0]?.attendee.name ?? null;
  const subtitleDetail = getAttendeeSubtitleDetail(attendee.customFieldValues, {
    checkboxYes: t("attendees.fields.checkboxYes"),
    multiSelectSeparator: t("attendees.overview.multiSelectSeparator"),
  });
  const pendingItemCount = attendee.assignedItems.filter(
    (item) => item.status === "PENDING",
  ).length;
  // Approving an attendee also approves its still-pending items in one click;
  // the action stays live until both the attendee and its items are approved.
  const approvalPlan = planAttendeeApproval({
    status,
    copies: attendee.assignedItems,
    canApproveItems: permissions.canApproveItems,
  });
  const approveAttendeeWithItems = async () => {
    if (approvalPlan.approveAttendee) {
      await mutations.approveAttendee(attendee.id);
    }
    if (approvalPlan.pendingItemIds.length > 0) {
      await assignedItemMutations.approveAssignedItems(
        approvalPlan.pendingItemIds,
      );
    }
  };
  // Items tab badge counts grouped item×date rows (matching the tab's
  // "N assigned items" summary), excluding revoked-only groups — not raw copies.
  const assignedItemGroupCount = groupAssignedItems(
    toGroupableAssignedItems(attendee.assignedItems),
  ).filter(
    (row) => row.statusSummary.total > row.statusSummary.byStatus.REVOKED,
  ).length;
  const submittedDate = formatAttendeeRowTimestamp(attendee.createdAt);
  const decisionSummary =
    pendingItemCount === 1
      ? t("attendees.actionBar.summaryPendingOne", { date: submittedDate })
      : pendingItemCount > 1
        ? t("attendees.actionBar.summaryPending", {
            count: pendingItemCount,
            date: submittedDate,
          })
        : t("attendees.actionBar.summarySubmitted", { date: submittedDate });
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
            ? assignedItemGroupCount
            : null,
          remarks: permissions.canViewAttendeeRemarks
            ? attendee.remarks.length
            : null,
          activity: permissions.canViewActivity ? activity.totalCount : null,
        }}
      />
      <AttendeeDetailTabContent
        workspaceSlug={workspaceSlug}
        eventSlug={eventSlug}
        attendee={attendee}
        activeTab={activeTab}
        activeFields={activeFields}
        relatedCandidates={relatedCandidates}
        eligibleItems={eligibleItems}
        eventDates={eventDates}
        timezone={timezone}
        permissions={permissions}
        isArchived={isArchived}
        mutations={mutations}
        assignedItemMutations={assignedItemMutations}
        remarkMutations={remarkMutations}
        relatedMutations={relatedMutations}
        activity={activity}
        activityPreview={activityPreview}
        onChanged={onChanged}
      />
      <AttendeeDecisionBar
        status={status}
        permissions={permissions}
        isArchived={isArchived}
        summary={decisionSummary}
        hasPendingItems={approvalPlan.pendingItemIds.length > 0}
        approve={approveAttendeeWithItems}
        decline={() => mutations.declineAttendee(attendee.id)}
        onChanged={onChanged}
      />
    </div>
  );
};
