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

/**
 * Remarks-tab wiring: create via the composer, plus per-card edit/delete for
 * managers. Every handler resolves `true` on success so the composer/card can
 * clear its draft or leave edit mode only when the change persisted. `busy` is
 * the shared in-flight flag (create/update/delete share one runner).
 */
export type AttendeeDetailNotesEditing = {
  canCreate: boolean;
  /** `attendee.remarks.manage` — reveals each card's edit/delete affordance. */
  canManage: boolean;
  busy: boolean;
  onCreate: (body: string) => Promise<boolean>;
  onUpdate: (remarkId: string, body: string) => Promise<boolean>;
  onDelete: (remarkId: string) => Promise<boolean>;
};

/** History-tab activity paging + the Overview "view full history" threshold. */
export type AttendeeDetailHistoryPaging = {
  /** Total activity entries on the server (Overview link threshold). */
  total: number;
  hasNextPage: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
};
