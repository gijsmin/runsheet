import type {
  AssignedItemCopy,
  AssignedItemStatus,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Pure orchestration for editing/assigning a grouped assignment, expressed as
 * `assign` / `remove` / `approve` instructions. The UI runs the instructions
 * through the real `assignItem` / `removeAssignedItem` mutations as one user
 * operation; `toApprove` and pending start-status are computed and tested here
 * but stay inert in production (no approve mutation, approval capability off).
 *
 * Tested separately from React — see `assigned-items-orchestration.test.ts`.
 */

export type AssignmentIntent = "save" | "saveAndApproveNew";

export type NewCopyStatus = Extract<AssignedItemStatus, "PENDING" | "APPROVED">;

/**
 * Assign-time approval intent sent to the `assignItem` mutation. API language
 * that mirrors the backend `AssignItemApprovalIntent` enum; the server maps it
 * to the stored status (`PENDING_REVIEW` → pending, `APPROVED` → approved).
 */
export type AssignApprovalIntent = "PENDING_REVIEW" | "APPROVED";

/**
 * Maps a new copy's UI status to the `assignItem` approval intent. Each new row
 * is created with its final status in one assign call — `APPROVED` copies are
 * never created pending and then approved.
 */
export const approvalIntentForStatus = (
  status: NewCopyStatus,
): AssignApprovalIntent =>
  status === "APPROVED" ? "APPROVED" : "PENDING_REVIEW";

/** Identity of one `item × eventDate` assignment group. */
type AssignmentTarget = {
  itemId: string;
  eventDateId: string | null;
};

/** Instruction to create `quantity` copies of one item on one date. */
export type AssignSpec = AssignmentTarget & {
  quantity: number;
  status: NewCopyStatus;
};

/** Instruction to soft-delete one existing copy. */
type RemoveSpec = { id: string };

/** Instruction to approve one existing copy (future approve mutation). */
type ApproveSpec = { id: string };

type AssignmentDeltaKind = "none" | "add" | "remove" | "replace";

export type AssignmentDelta = {
  kind: AssignmentDeltaKind;
  toAssign: AssignSpec[];
  toRemove: RemoveSpec[];
  toApprove: ApproveSpec[];
  /** Copies among `toRemove` that are issued/downloaded (protected). */
  protectedRemovals: RemoveSpec[];
  /** True when the operation removes protected copies — confirm before run. */
  requiresConfirmation: boolean;
  /** Status new copies start with given intent + approval capability. */
  newCopyStatus: NewCopyStatus;
  addedCount: number;
  removedCount: number;
};

export type GroupEditInput = {
  current: AssignmentTarget & { copies: readonly AssignedItemCopy[] };
  desired: AssignmentTarget & { quantity: number };
  intent: AssignmentIntent;
  /** Whether new copies may start as pending (approval flow available). */
  approvalEnabled: boolean;
};

export type AssignmentEditDateError = "dateRequired";

export type AssignmentEditDateState = {
  eventDateId: string | null;
  error: AssignmentEditDateError | null;
};

/**
 * A copy is protected from silent removal once it is issued (a download marks a
 * copy issued per the domain). Protected copies are removed last and only with
 * confirmation. In production no copy carries issue data, so nothing is
 * protected.
 */
export const isProtectedCopy = (copy: AssignedItemCopy): boolean =>
  Boolean(copy.issue) || Boolean(copy.downloadable?.available && copy.issue);

/** New-copy start status: approve-new forces APPROVED; otherwise pending when
 * the approval flow is available, else APPROVED (production assign behavior). */
export const resolveNewCopyStatus = (
  intent: AssignmentIntent,
  approvalEnabled: boolean,
): NewCopyStatus => {
  if (intent === "saveAndApproveNew") return "APPROVED";
  return approvalEnabled ? "PENDING" : "APPROVED";
};

export const resolveAssignmentEditDate = (input: {
  supportsDates: boolean;
  dates: readonly { id: string }[];
  selectedDateId: string | null;
}): AssignmentEditDateState => {
  if (!input.supportsDates) {
    return { eventDateId: null, error: null };
  }
  if (input.selectedDateId) {
    const selectedStillValid = input.dates.some(
      (date) => date.id === input.selectedDateId,
    );
    if (selectedStillValid) {
      return { eventDateId: input.selectedDateId, error: null };
    }
  }
  const onlyDate = input.dates.length === 1 ? input.dates[0] : undefined;
  if (onlyDate) {
    return { eventDateId: onlyDate.id, error: null };
  }
  return { eventDateId: null, error: "dateRequired" };
};

/**
 * Compute the delta to take a single grouped assignment from `current` to
 * `desired`.
 *
 * - Quantity increase → assign only the delta.
 * - Quantity decrease → remove only the delta, newest-removable-first,
 *   preferring non-protected copies; protected copies trigger confirmation.
 * - Item or date change → replace: remove the whole current group + assign the
 *   new group (same protection guard).
 */
export const computeAssignmentDelta = (
  input: GroupEditInput,
): AssignmentDelta => {
  const { current, desired, intent, approvalEnabled } = input;
  const newCopyStatus = resolveNewCopyStatus(intent, approvalEnabled);
  const identityChanged =
    current.itemId !== desired.itemId ||
    current.eventDateId !== desired.eventDateId;

  let kind: AssignmentDeltaKind = "none";
  let toAssign: AssignSpec[] = [];
  let removals: RemovalChoice[] = [];
  let addedCount = 0;

  if (identityChanged) {
    // Item or date change → replace the whole group.
    kind = "replace";
    removals = current.copies.map((copy) => ({
      id: copy.id,
      protectedCopy: isProtectedCopy(copy),
    }));
    if (desired.quantity > 0) {
      toAssign = [
        {
          itemId: desired.itemId,
          eventDateId: desired.eventDateId,
          quantity: desired.quantity,
          status: newCopyStatus,
        },
      ];
      addedCount = desired.quantity;
    }
  } else {
    const delta = desired.quantity - current.copies.length;
    if (delta > 0) {
      kind = "add";
      addedCount = delta;
      toAssign = [
        {
          itemId: desired.itemId,
          eventDateId: desired.eventDateId,
          quantity: delta,
          status: newCopyStatus,
        },
      ];
    } else if (delta < 0) {
      kind = "remove";
      removals = selectRemovals(current.copies, -delta);
    }
  }

  const toRemove = removals.map((choice) => ({ id: choice.id }));
  const protectedRemovals = removals
    .filter((choice) => choice.protectedCopy)
    .map((choice) => ({ id: choice.id }));

  // Approve only the existing pending copies that survive this operation;
  // copies being removed (or the whole group in a replace) are never approved.
  const removedIds = new Set(toRemove.map((spec) => spec.id));
  const toApprove: ApproveSpec[] =
    intent === "saveAndApproveNew"
      ? current.copies
          .filter(
            (copy) => !removedIds.has(copy.id) && copy.status === "PENDING",
          )
          .map((copy) => ({ id: copy.id }))
      : [];

  return {
    kind,
    toAssign,
    toRemove,
    toApprove,
    protectedRemovals,
    requiresConfirmation: protectedRemovals.length > 0,
    newCopyStatus,
    addedCount,
    removedCount: toRemove.length,
  };
};

/**
 * Plan a multi-date assignment: quantity applies **per selected date**, each
 * date becoming its own `item × date` group. `[null]` assigns a single not-
 * date-specific group.
 */
export const planMultiDateAssignment = (input: {
  itemId: string;
  eventDateIds: readonly (string | null)[];
  quantityPerDate: number;
  intent: AssignmentIntent;
  approvalEnabled: boolean;
}): AssignSpec[] => {
  const status = resolveNewCopyStatus(input.intent, input.approvalEnabled);
  return input.eventDateIds.map((eventDateId) => ({
    itemId: input.itemId,
    eventDateId,
    quantity: input.quantityPerDate,
    status,
  }));
};

/** Total copies created by a list of assign specs (e.g. for "Assign N items"). */
export const totalAssignedCopies = (specs: readonly AssignSpec[]): number =>
  specs.reduce((sum, spec) => sum + spec.quantity, 0);

type RemovalChoice = RemoveSpec & { protectedCopy: boolean };

/**
 * Choose `count` copies to remove, newest-removable-first: non-protected copies
 * (newest createdAt first), then protected copies (newest first) only if still
 * short. Mirrors "remove newest removable rows first, prefer not issued".
 */
const selectRemovals = (
  copies: readonly AssignedItemCopy[],
  count: number,
): RemovalChoice[] => {
  const newestFirst = (a: AssignedItemCopy, b: AssignedItemCopy) =>
    a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
  const removable = copies
    .filter((copy) => !isProtectedCopy(copy))
    .sort(newestFirst);
  const protectedCopies = copies.filter(isProtectedCopy).sort(newestFirst);
  const ordered = [...removable, ...protectedCopies];
  return ordered.slice(0, count).map((copy) => ({
    id: copy.id,
    protectedCopy: isProtectedCopy(copy),
  }));
};
