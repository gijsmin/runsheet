import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { cn } from "@runsheet/ui/lib/utils";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDownIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import { useAssignedItemsActions } from "@/modules/attendees/api/use-assigned-items-actions";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import type { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import { AssignedItemsOverviewSection } from "@/modules/attendees/components/assigned-items/assigned-items-overview-section";
import { AttendeeDetailFieldRow } from "@/modules/attendees/components/attendee-detail-field-row";
import { ATTENDEES_DRAWER_TO } from "@/modules/attendees/components/attendee-detail-tabs";
import {
  type AttendeeActivityPreview,
  AttendeeActivityPreviewSection,
} from "@/modules/attendees/components/attendee-overview-tab/activity-preview";
import {
  AttendeeRelatedSection,
  type RelatedCandidate,
} from "@/modules/attendees/components/attendee-related-section";
import { toGroupableAssignedItems } from "@/modules/attendees/lib/assigned-items-display";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  type AssignedItemsCapabilities,
  PRODUCTION_CAPABILITIES,
} from "@/modules/attendees/lib/assigned-items-types";
import type { CustomFieldValueEntry } from "@/modules/attendees/lib/attendee-form-model";
import { parseAttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import { buildAttendeeOverviewModel } from "@/modules/attendees/lib/attendee-overview-model";
import type { AttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

export type AttendeeOverviewTabProps = {
  /** Route params for the related-attendee row links. */
  workspaceSlug: string;
  eventSlug: string;
  attendee: AttendeeDetailRecord;
  /** ACTIVE custom fields of the attendee's current guestlist (resolved by the container). */
  activeFields: readonly CustomFieldRecord[];
  /** Same-event attendees for the related-attendee picker (resolved by the container). */
  relatedCandidates: readonly RelatedCandidate[];
  /** Eligible items (with valid dates) + event dates for the assign flow. */
  eligibleItems: readonly AssignableItemOption[];
  eventDates: readonly EventDateOption[];
  /** Event timezone for assigned-item date lines. */
  timezone: string;
  permissions: AttendeePermissions;
  /** Archived event ⇒ read-only; the backend stays authoritative. */
  isArchived: boolean;
  mutations: ReturnType<typeof useAttendeeMutations>;
  assignedItemMutations: ReturnType<typeof useAssignedItemMutations>;
  relatedMutations: ReturnType<typeof useRelatedAttendeeMutations>;
  /** Recent-activity preview (rows + a "View all" link); omitted without access. */
  activityPreview?: AttendeeActivityPreview | undefined;
  onChanged: () => void;
};

/**
 * Read-first Overview tab body for the attendee drawer (CONFIRMED PRODUCT
 * DECISION; design `QuickFields.png`). The DETAILS grid holds ONLY the guestlist's
 * custom fields — name + email edit inline in the header, and guestlist changes
 * through the header overflow menu, so identity is never duplicated here. Each
 * value reads as plain text at rest; hovering an editable value fills it with
 * `bg-hover` and reveals a pencil, and click-to-edit persists on
 * Enter/blur/selection through `setAttendeeCustomFieldValues` — there is no edit
 * form and no global save footer. Custom fields past `CUSTOM_FIELDS_VISIBLE_LIMIT`
 * collapse behind a "Show all fields" toggle. When the viewer lacks
 * `attendee.update` or the event is archived, every value renders read-only and
 * never enters edit mode. Related attendees live in their own section; status +
 * approve/decline live in the header/footer (not here). The backend stays
 * authoritative.
 */
export const AttendeeOverviewTab = ({
  workspaceSlug,
  eventSlug,
  attendee,
  activeFields,
  relatedCandidates,
  eligibleItems,
  timezone,
  permissions,
  isArchived,
  mutations,
  assignedItemMutations,
  relatedMutations,
  activityPreview,
  onChanged,
}: AttendeeOverviewTabProps) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const [showAllFields, setShowAllFields] = useState(false);
  const assignedItemActions = useAssignedItemsActions({
    attendeeId: attendee.id,
    approvalEnabled: true,
    canApproveAssignments: permissions.canApproveItems,
    mutations: assignedItemMutations,
    onChanged,
  });
  // Review-first assignment: plain assign creates pending rows; `item.approve`
  // holders also get the "Assign & approve" affordance. Issuing/download stay off.
  const itemsCapabilities: AssignedItemsCapabilities = {
    ...PRODUCTION_CAPABILITIES,
    canApproveAssignments: permissions.canApproveItems,
    canManageApprovals: permissions.canApproveItems,
  };
  const {
    canEdit,
    canManageRelated,
    hasOverflowFields,
    visibleFields,
    storedById,
  } = useMemo(
    () =>
      buildAttendeeOverviewModel({
        activeFields,
        customFieldValues: attendee.customFieldValues,
        showAllFields,
        canUpdate: permissions.canUpdate,
        canManageRelated: permissions.canManageRelated,
        isArchived,
      }),
    [
      activeFields,
      attendee.customFieldValues,
      isArchived,
      permissions.canManageRelated,
      permissions.canUpdate,
      showAllFields,
    ],
  );

  // The mutation returns the full attendee; graphcache replaces the entity, so
  // the drawer + header subtitle update without an explicit refetch (no
  // onChanged) — a value edit changes neither the list nor the display number.
  const persistCustomFields = (entries: CustomFieldValueEntry[]) =>
    mutations.setAttendeeCustomFieldValues(attendee.id, { values: entries });

  return (
    <WorkspacePaneBody>
      <div className="pb-6">
        {/* The DETAILS grid holds only custom fields (identity moved to the
            header). A guestlist with no custom fields hides the section entirely
            rather than showing an empty Details block. */}
        {activeFields.length > 0 ? (
          <DrawerSection title={t("attendees.overview.quickFieldsTitle")}>
            <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
              {visibleFields.map((field) => (
                <AttendeeDetailFieldRow
                  key={field.id}
                  field={field}
                  value={storedById.get(field.id) ?? null}
                  activeFields={activeFields}
                  storedById={storedById}
                  readOnly={!canEdit}
                  commit={persistCustomFields}
                />
              ))}
            </div>

            {hasOverflowFields ? (
              <button
                type="button"
                aria-expanded={showAllFields}
                onClick={() => setShowAllFields((prev) => !prev)}
                className="mt-2 flex items-center gap-1 rounded-md px-2 py-1 text-text-2 text-xs outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-soft"
              >
                <ChevronDownIcon
                  className={cn(
                    "size-3.5 transition-transform",
                    showAllFields && "rotate-180",
                  )}
                  aria-hidden="true"
                />
                {showAllFields
                  ? t("attendees.overview.showFewerFields")
                  : t("attendees.overview.showAllFields")}
              </button>
            ) : null}
          </DrawerSection>
        ) : null}

        {permissions.canViewAssignedItems ? (
          <AssignedItemsOverviewSection
            assignedItems={toGroupableAssignedItems(attendee.assignedItems)}
            eligibleItems={eligibleItems}
            timezone={timezone}
            capabilities={itemsCapabilities}
            approvalEnabled={true}
            canManage={permissions.canAssignItems && !isArchived}
            attendeeName={attendee.name}
            attendeeDisplayId={attendee.displayId}
            onAssign={assignedItemActions.assign}
            onViewAll={() =>
              void navigate({
                to: ATTENDEES_DRAWER_TO,
                params: {
                  workspaceSlug,
                  eventSlug,
                  drawerSegment: attendee.guestlist.slug,
                  drawerDetailSegment: attendee.displayId,
                  drawerTabSegment: "items",
                },
                search: (current) => parseAttendeeListSearch(current),
              })
            }
            onSaveAllocations={assignedItemActions.saveAllocationQuantities}
            onRemoveAll={assignedItemActions.removeAllRemovable}
            onViewActivity={
              permissions.canViewActivity
                ? () =>
                    void navigate({
                      to: ATTENDEES_DRAWER_TO,
                      params: {
                        workspaceSlug,
                        eventSlug,
                        drawerSegment: attendee.guestlist.slug,
                        drawerDetailSegment: attendee.displayId,
                        drawerTabSegment: "activity",
                      },
                      search: (current) => parseAttendeeListSearch(current),
                    })
                : undefined
            }
          />
        ) : null}

        {/* Related attendees live inside Overview; the standalone Related tab
            does not exist (locked Task 01 tab set). Gated by attendee.related.*. */}
        {permissions.canViewRelated ? (
          <AttendeeRelatedSection
            selfId={attendee.id}
            workspaceSlug={workspaceSlug}
            eventSlug={eventSlug}
            relatedAttendees={attendee.relatedAttendees}
            candidates={relatedCandidates}
            canManage={canManageRelated}
            addRelatedAttendee={(input) =>
              relatedMutations.addRelatedAttendee(attendee.id, input)
            }
            removeRelatedAttendee={(relatedAttendeeId) =>
              relatedMutations.removeRelatedAttendee(
                attendee.id,
                relatedAttendeeId,
              )
            }
            onChanged={onChanged}
          />
        ) : null}

        {/* Recent-activity preview (design `screens/detail` RECENT ACTIVITY);
            "View all" routes to the Activity tab. Hidden without access. */}
        {activityPreview ? (
          <AttendeeActivityPreviewSection
            title={t("attendees.overview.recentActivityTitle")}
            preview={activityPreview}
          />
        ) : null}
      </div>
    </WorkspacePaneBody>
  );
};
