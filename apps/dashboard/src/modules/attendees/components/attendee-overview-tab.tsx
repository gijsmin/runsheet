import { useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { cn } from "@runsheet/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { ChevronDownIcon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import type { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import type {
  AssignItemEligibleItem,
  AssignItemEventDate,
} from "@/modules/attendees/components/attendee-assign-item-dialog";
import { AttendeeDetailFieldRow } from "@/modules/attendees/components/attendee-detail-field-row";
import { ATTENDEES_DRAWER_TO } from "@/modules/attendees/components/attendee-detail-tabs";
import {
  AttendeeRelatedSection,
  type RelatedCandidate,
} from "@/modules/attendees/components/attendee-related-section";
import { formatAssignedItemDate } from "@/modules/attendees/lib/assigned-item-display";
import type { AttendeeAssignedItem } from "@/modules/attendees/lib/attendee-detail-records";
import {
  type CustomFieldValueEntry,
  type FieldValue,
  toValueEntries,
} from "@/modules/attendees/lib/attendee-form-model";
import { parseAttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import type { AttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import { ActivityRow } from "@/modules/workspaces/activity/components/activity-row";

/** Read-only actor lookup for the compact Overview activity preview. */
const EMPTY_ACTOR_OPTIONS = new Map();

/**
 * Recent-activity preview shown at the bottom of Overview (design
 * `screens/detail` RECENT ACTIVITY). Rows reuse the shared `ActivityRow`; the
 * drawer supplies the slice + a "View all" link to the Activity tab.
 */
export type AttendeeActivityPreview = {
  workspaceSlug: string;
  rows: readonly AttendeeActivityNode[];
  viewAll: ReactNode;
};

/**
 * Custom fields shown before the "Show all fields" toggle. With `<= LIMIT` custom
 * fields there is no toggle.
 */
const CUSTOM_FIELDS_VISIBLE_LIMIT = 6;

export type AttendeeOverviewTabProps = {
  /** Route params for the related-attendee row links. */
  workspaceSlug: string;
  eventSlug: string;
  attendee: AttendeeDetailRecord;
  /** ACTIVE custom fields of the attendee's current guestlist (resolved by the container). */
  activeFields: readonly CustomFieldRecord[];
  /** Same-event attendees for the related-attendee picker (resolved by the container). */
  relatedCandidates: readonly RelatedCandidate[];
  /** Eligible items + dates for the Overview assigned-item picker. */
  eligibleItems: readonly AssignItemEligibleItem[];
  eventDates: readonly AssignItemEventDate[];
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
  timezone,
  permissions,
  isArchived,
  mutations,
  relatedMutations,
  activityPreview,
  onChanged,
}: AttendeeOverviewTabProps) => {
  const t = useTranslation();
  const [showAllFields, setShowAllFields] = useState(false);

  // Edits are read-only on an archived event (spec 0029 §State Transitions); the
  // backend `assertEventEditable` rule stays authoritative.
  const canEdit = permissions.canUpdate && !isArchived;
  const canManageRelated = permissions.canManageRelated && !isArchived;

  // The first fields show; the rest collapse behind "Show all fields".
  const hasOverflowFields = activeFields.length > CUSTOM_FIELDS_VISIBLE_LIMIT;
  const visibleFields =
    hasOverflowFields && !showAllFields
      ? activeFields.slice(0, CUSTOM_FIELDS_VISIBLE_LIMIT)
      : activeFields;

  // Stored custom-field values keyed by field id (siblings preserved on commit).
  const storedById = useMemo(() => {
    const map = new Map<string, FieldValue>();
    for (const entry of toValueEntries(attendee.customFieldValues)) {
      map.set(entry.customFieldId, entry.value);
    }
    return map;
  }, [attendee.customFieldValues]);

  const persistCustomFields = (entries: CustomFieldValueEntry[]) =>
    mutations
      .setAttendeeCustomFieldValues(attendee.id, { values: entries })
      .then((result) => {
        onChanged();
        return result;
      });

  return (
    <WorkspacePaneBody>
      <div className="pb-6">
        {/* The DETAILS grid holds only custom fields (identity moved to the
            header); a guestlist with no custom fields still shows the section
            empty state so the panel does not silently skip Details. */}
        <DrawerSection title={t("attendees.overview.quickFieldsTitle")}>
          {activeFields.length > 0 ? (
            <>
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
            </>
          ) : (
            <p className="text-text-3 text-xs">
              {t("attendees.fields.emptyCustomFields")}
            </p>
          )}
        </DrawerSection>

        {permissions.canViewAssignedItems ? (
          <AttendeeAssignedItemsSummary
            workspaceSlug={workspaceSlug}
            eventSlug={eventSlug}
            attendee={attendee}
            timezone={timezone}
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
        {activityPreview && activityPreview.rows.length > 0 ? (
          <DrawerSection
            title={t("attendees.overview.recentActivityTitle")}
            action={activityPreview.viewAll}
          >
            <div className="overflow-hidden rounded-[10px] border border-border-2">
              {activityPreview.rows.map((row) => (
                <ActivityRow
                  key={row.id}
                  row={row}
                  actorOptionsById={EMPTY_ACTOR_OPTIONS}
                  compactTimestamp
                  formatContext={{}}
                  workspaceSlug={activityPreview.workspaceSlug}
                />
              ))}
            </div>
          </DrawerSection>
        ) : null}
      </div>
    </WorkspacePaneBody>
  );
};

type AssignedItemSummaryStatus = Extract<
  AttendeeAssignedItem["status"],
  "PENDING" | "APPROVED" | "DECLINED"
>;

type AssignedItemSummaryRecord = AttendeeAssignedItem & {
  status: AssignedItemSummaryStatus;
};

type AssignedItemSummaryGroup = {
  key: string;
  assignedItem: AssignedItemSummaryRecord;
  quantity: number;
};

const ASSIGNED_ITEM_SUMMARY_LIMIT = 3;

const SUMMARY_ITEM_STATUSES: readonly AssignedItemSummaryStatus[] = [
  "PENDING",
  "APPROVED",
  "DECLINED",
];

const SUMMARY_STATUS_TONE: Record<AssignedItemSummaryStatus, StatusBadgeTone> =
  {
    PENDING: "warning",
    APPROVED: "success",
    DECLINED: "danger",
  };

const SUMMARY_STATUS_LABEL = {
  PENDING: "attendees.items.statusPending",
  APPROVED: "attendees.items.statusApproved",
  DECLINED: "attendees.items.statusDeclined",
} as const;

const AttendeeAssignedItemsSummary = ({
  workspaceSlug,
  eventSlug,
  attendee,
  timezone,
}: {
  workspaceSlug: string;
  eventSlug: string;
  attendee: AttendeeDetailRecord;
  timezone: string;
}) => {
  const t = useTranslation();
  const groups = useMemo(
    () => groupAssignedItemSummary(attendee.assignedItems),
    [attendee.assignedItems],
  );
  const visibleGroups = groups.slice(0, ASSIGNED_ITEM_SUMMARY_LIMIT);
  const hiddenCount = Math.max(0, groups.length - visibleGroups.length);

  return (
    <DrawerSection
      title={t("attendees.items.sectionTitle")}
      action={
        <Link
          to={ATTENDEES_DRAWER_TO}
          params={{
            workspaceSlug,
            eventSlug,
            drawerSegment: attendee.guestlist.slug,
            drawerDetailSegment: attendee.displayId,
            drawerTabSegment: "items",
          }}
          search={(current) => parseAttendeeListSearch(current)}
          className="rounded-md px-2 py-1 font-medium text-brand-soft-fg text-xs outline-none transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-brand-soft"
        >
          {t("attendees.items.viewAssignedItems")}
        </Link>
      }
    >
      {visibleGroups.length > 0 ? (
        <>
          <div className="overflow-hidden rounded-[10px] border border-border-2">
            {visibleGroups.map((group) => {
              const { assignedItem } = group;
              const dateLabel = formatAssignedItemDate(
                assignedItem.eventDate,
                timezone,
              );
              const itemLabel =
                group.quantity > 1
                  ? t("attendees.items.quantityName", {
                      quantity: group.quantity,
                      name: assignedItem.item.name,
                    })
                  : assignedItem.item.name;
              return (
                <div
                  key={group.key}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 border-border-1 border-b px-3.5 py-2.5 last:border-b-0"
                >
                  <div className="min-w-0">
                    <span className="block truncate font-medium text-foreground text-sm">
                      {itemLabel}
                    </span>
                    {dateLabel ? (
                      <span className="block truncate text-text-3 text-xs leading-tight">
                        {dateLabel}
                      </span>
                    ) : null}
                  </div>
                  <StatusBadge
                    tone={SUMMARY_STATUS_TONE[assignedItem.status]}
                    label={t(SUMMARY_STATUS_LABEL[assignedItem.status])}
                  />
                </div>
              );
            })}
          </div>
          {hiddenCount > 0 ? (
            <p className="mt-2 text-text-3 text-xs">
              {t("attendees.items.moreAssignedItems", { count: hiddenCount })}
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-text-3 text-xs">
          {t("attendees.items.emptyDescription")}
        </p>
      )}
    </DrawerSection>
  );
};

const groupAssignedItemSummary = (
  assignedItems: readonly AttendeeAssignedItem[],
): AssignedItemSummaryGroup[] => {
  const groups = new Map<string, AssignedItemSummaryGroup>();

  for (const assignedItem of assignedItems) {
    if (!isSummaryAssignedItem(assignedItem)) continue;
    const eventDateKey = assignedItem.eventDate?.id ?? "all-dates";
    const key = `${assignedItem.item.id}:${eventDateKey}:${assignedItem.status}`;
    const existing = groups.get(key);

    if (existing) {
      existing.quantity += 1;
      continue;
    }

    groups.set(key, { key, assignedItem, quantity: 1 });
  }

  return Array.from(groups.values());
};

const isSummaryAssignedItem = (
  assignedItem: AttendeeAssignedItem,
): assignedItem is AssignedItemSummaryRecord =>
  SUMMARY_ITEM_STATUSES.some((status) => status === assignedItem.status);
