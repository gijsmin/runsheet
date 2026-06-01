import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import type { ReactNode } from "react";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import { AttendeeActivityTab } from "@/modules/attendees/components/attendee-activity-tab";
import { AttendeeAssignedItemsSection } from "@/modules/attendees/components/attendee-assigned-items-section";
import { AttendeeNotesTab } from "@/modules/attendees/components/attendee-notes-tab";
import { AttendeeOverviewTab } from "@/modules/attendees/components/attendee-overview-tab";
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
  | "noteMutations"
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
  noteMutations,
  relatedMutations,
  activity,
  activityPreview,
  onChanged,
}: AttendeeDetailTabContentProps) => (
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
        <AttendeeAccessLimitedState kind="items" />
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
        <AttendeeAccessLimitedState kind="notes" />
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
