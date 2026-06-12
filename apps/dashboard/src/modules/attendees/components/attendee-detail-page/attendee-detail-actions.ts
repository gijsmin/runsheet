import type { RelatedAttendee } from "./attendee-detail-view-model";

/**
 * Optional action contexts injected by the route container (absent in Storybook
 * → the page renders read-only previews). Kept separate from the view-model
 * data contract so the static fixture stays purely presentational.
 */

/** Assign-item affordance for the Assigned-items header + empty state. */
export type AttendeeDetailAssigning = {
  /** Hide the button when the viewer lacks `item.assign`. */
  canAssign: boolean;
  /** Open the assign-item dialog. */
  onAssign: () => void;
};

/** Related-attendee add/edit/remove affordances (per-row ellipsis menu). */
export type AttendeeDetailRelatedEditing = {
  canManage: boolean;
  /** Link id currently mutating (disables that row's controls), else null. */
  busyId: string | null;
  onAdd: () => void;
  onEdit: (related: RelatedAttendee) => void;
  onRemove: (related: RelatedAttendee) => void;
};

/** Notes-tab composer wiring (create only). */
export type AttendeeDetailNotesEditing = {
  canCreate: boolean;
  busy: boolean;
  /** Resolves `true` on success so the composer clears its draft. */
  onCreate: (body: string) => Promise<boolean>;
};

/** History-tab activity paging + the Overview "view full history" threshold. */
export type AttendeeDetailHistoryPaging = {
  /** Total activity entries on the server (Overview link threshold). */
  total: number;
  hasNextPage: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
};
