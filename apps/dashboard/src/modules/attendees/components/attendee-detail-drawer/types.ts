import type { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import type { useAttendeeNoteMutations } from "@/modules/attendees/api/use-attendee-note-mutations";
import type { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import type {
  AssignItemEligibleItem,
  AssignItemEventDate,
} from "@/modules/attendees/components/attendee-assign-item-dialog";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section";
import type { AttendeeDrawerTab } from "@/modules/attendees/lib/parse-attendee-route";
import type { AttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

export type GuestlistOption = { id: string; name: string };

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
  /** Archived event => read-only; the backend stays authoritative. */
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
