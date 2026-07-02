import type {
  AssignedItemCopy,
  AssignedItemStatus,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Pure orchestration for editing/assigning a grouped assignment, expressed as
 * `assign` / `remove` instructions. The UI runs the instructions through the
 * real `assignItem` / `removeAssignedItem` mutations as one user operation.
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

export type AssignmentDelta = {
  toAssign: AssignSpec[];
  toRemove: RemoveSpec[];
};

export type GroupEditInput = {
  current: AssignmentTarget & { copies: readonly AssignedItemCopy[] };
  desired: AssignmentTarget & { quantity: number };
  intent: AssignmentIntent;
  /** Whether new copies may start as pending (approval flow available). */
  approvalEnabled: boolean;
};

/**
 * A copy is protected from silent removal once it is issued (a persisted
 * `issuedAt` maps to `issue`, 0035). Protected copies are removed last.
 */
export const isProtectedCopy = (copy: AssignedItemCopy): boolean =>
  Boolean(copy.issue);

/** New-copy start status: approve-new forces APPROVED; otherwise pending when
 * the approval flow is available, else APPROVED (production assign behavior). */
export const resolveNewCopyStatus = (
  intent: AssignmentIntent,
  approvalEnabled: boolean,
): NewCopyStatus => {
  if (intent === "saveAndApproveNew") return "APPROVED";
  return approvalEnabled ? "PENDING" : "APPROVED";
};

/**
 * Compute the delta to take a single grouped assignment from `current` to
 * `desired`.
 *
 * - Quantity increase → assign only the delta.
 * - Quantity decrease → remove only the delta, newest-removable-first,
 *   preferring non-protected copies.
 * - Item or date change → replace: remove the whole current group + assign the
 *   new group.
 */
export const computeAssignmentDelta = (
  input: GroupEditInput,
): AssignmentDelta => {
  const { current, desired, intent, approvalEnabled } = input;
  const newCopyStatus = resolveNewCopyStatus(intent, approvalEnabled);
  const identityChanged =
    current.itemId !== desired.itemId ||
    current.eventDateId !== desired.eventDateId;

  let toAssign: AssignSpec[] = [];
  let toRemove: RemoveSpec[] = [];

  if (identityChanged) {
    // Item or date change → replace the whole group.
    toRemove = current.copies.map((copy) => ({ id: copy.id }));
    if (desired.quantity > 0) {
      toAssign = [
        {
          itemId: desired.itemId,
          eventDateId: desired.eventDateId,
          quantity: desired.quantity,
          status: newCopyStatus,
        },
      ];
    }
  } else {
    const delta = desired.quantity - current.copies.length;
    if (delta > 0) {
      toAssign = [
        {
          itemId: desired.itemId,
          eventDateId: desired.eventDateId,
          quantity: delta,
          status: newCopyStatus,
        },
      ];
    } else if (delta < 0) {
      toRemove = selectRemovals(current.copies, -delta);
    }
  }

  return { toAssign, toRemove };
};

/**
 * Choose `count` copies to remove, newest-removable-first: non-protected copies
 * (newest createdAt first), then protected copies (newest first) only if still
 * short. Mirrors "remove newest removable rows first, prefer not issued".
 */
const selectRemovals = (
  copies: readonly AssignedItemCopy[],
  count: number,
): RemoveSpec[] => {
  const newestFirst = (a: AssignedItemCopy, b: AssignedItemCopy) =>
    a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
  const removable = copies
    .filter((copy) => !isProtectedCopy(copy))
    .sort(newestFirst);
  const protectedCopies = copies.filter(isProtectedCopy).sort(newestFirst);
  return [...removable, ...protectedCopies]
    .slice(0, count)
    .map((copy) => ({ id: copy.id }));
};
