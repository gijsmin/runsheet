import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { type ReactNode, useCallback } from "react";
import { useAssignedItemsActions } from "@/modules/attendees/api/use-assigned-items-actions";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import { AssignedItemsTab } from "@/modules/attendees/components/assigned-items/assigned-items-tab";
import { AttendeeActivityTab } from "@/modules/attendees/components/attendee-activity-tab";
import { ATTENDEES_DRAWER_TO } from "@/modules/attendees/components/attendee-detail-tabs";
import { AttendeeOverviewTab } from "@/modules/attendees/components/attendee-overview-tab";
import { AttendeeRemarksTab } from "@/modules/attendees/components/attendee-remarks-tab";
import { toGroupableAssignedItems } from "@/modules/attendees/lib/assigned-items-display";
import type { AssignedItemsCapabilities } from "@/modules/attendees/lib/assigned-items-types";
import { PRODUCTION_CAPABILITIES } from "@/modules/attendees/lib/assigned-items-types";
import {
  type AttendeeListSearch,
  DEFAULT_ATTENDEE_LIST_SEARCH,
} from "@/modules/attendees/lib/attendee-list-search";
import type { AttendeeDrawerTab } from "@/modules/attendees/lib/parse-attendee-route";
import { AttendeeAccessLimitedState } from "./access-limited-state";
import type { AttendeeDetailDrawerProps } from "./types";

type AttendeeDetailTabContentProps = Pick<
  AttendeeDetailDrawerProps,
  | "workspaceSlug"
  | "eventSlug"
  | "attendee"
  | "activeFields"
  | "relatedCandidates"
  | "eligibleItems"
  | "eventDates"
  | "timezone"
  | "permissions"
  | "isArchived"
  | "mutations"
  | "assignedItemMutations"
  | "remarkMutations"
  | "relatedMutations"
  | "activity"
  | "onChanged"
> & {
  activeTab: AttendeeDrawerTab;
  activityPreview:
    | {
        workspaceSlug: string;
        rows: readonly AttendeeActivityNode[];
        viewAll: ReactNode;
      }
    | undefined;
};

/** Renders the active attendee detail tab body. */
export const AttendeeDetailTabContent = ({
  workspaceSlug,
  eventSlug,
  attendee,
  activeTab,
  activeFields,
  relatedCandidates,
  eligibleItems,
  eventDates,
  timezone,
  permissions,
  isArchived,
  mutations,
  assignedItemMutations,
  remarkMutations,
  relatedMutations,
  activity,
  activityPreview,
  onChanged,
}: AttendeeDetailTabContentProps) => {
  const assignedItemActions = useAssignedItemsActions({
    attendeeId: attendee.id,
    approvalEnabled: true,
    canApproveAssignments: permissions.canApproveItems,
    mutations: assignedItemMutations,
    onChanged,
  });

  const navigate = useNavigate();
  const routeParams = useParams({ strict: false });
  const routeSearch = useSearch({
    strict: false,
  }) as Partial<AttendeeListSearch>;
  // "View activity" switches the drawer to its Activity tab (unfiltered today;
  // TODO: filter the feed to this item once per-item activity is supported).
  const handleViewActivity = useCallback(() => {
    void navigate({
      to: ATTENDEES_DRAWER_TO,
      params: {
        workspaceSlug,
        eventSlug,
        drawerSegment: routeParams.drawerSegment,
        drawerDetailSegment: attendee.displayId,
        drawerTabSegment: "activity",
      },
      search: {
        search: routeSearch.search ?? DEFAULT_ATTENDEE_LIST_SEARCH.search,
        status: routeSearch.status ?? DEFAULT_ATTENDEE_LIST_SEARCH.status,
      },
    });
  }, [
    navigate,
    workspaceSlug,
    eventSlug,
    routeParams.drawerSegment,
    attendee.displayId,
    routeSearch.search,
    routeSearch.status,
  ]);

  // Review-first assignment is on: a plain assign creates pending rows, and
  // viewers with `item.approve` get "Assign & approve" plus the approval
  // lifecycle. Issuing/download stay gated off (no real behavior yet).
  const itemsCapabilities: AssignedItemsCapabilities = {
    ...PRODUCTION_CAPABILITIES,
    canApproveAssignments: permissions.canApproveItems,
    canManageApprovals: permissions.canApproveItems,
  };

  return (
    <>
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
            <AssignedItemsTab
              assignedItems={toGroupableAssignedItems(attendee.assignedItems)}
              eligibleItems={eligibleItems}
              eventDates={eventDates}
              timezone={timezone}
              capabilities={itemsCapabilities}
              approvalEnabled={true}
              canManage={permissions.canAssignItems && !isArchived}
              attendeeName={attendee.name}
              attendeeDisplayId={attendee.displayId}
              busy={assignedItemActions.busy}
              onAssign={assignedItemActions.assign}
              onSaveAllocations={assignedItemActions.saveAllocationQuantities}
              onRemoveAll={assignedItemActions.removeAllRemovable}
              onViewActivity={
                permissions.canViewActivity
                  ? () => handleViewActivity()
                  : undefined
              }
            />
          </WorkspacePaneBody>
        ) : (
          <AttendeeAccessLimitedState kind="items" />
        )
      ) : null}
      {activeTab === "remarks" ? (
        permissions.canViewAttendeeRemarks ? (
          <AttendeeRemarksTab
            remarks={attendee.remarks}
            canManage={permissions.canManageAttendeeRemarks && !isArchived}
            addRemark={(body) =>
              remarkMutations.createAttendeeRemark(attendee.id, { body })
            }
            updateRemark={(remarkId, body) =>
              remarkMutations.updateAttendeeRemark(remarkId, { body })
            }
            deleteRemark={remarkMutations.deleteAttendeeRemark}
            onChanged={onChanged}
          />
        ) : (
          <AttendeeAccessLimitedState kind="remarks" />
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
          <AttendeeAccessLimitedState kind="activity" />
        )
      ) : null}
    </>
  );
};
