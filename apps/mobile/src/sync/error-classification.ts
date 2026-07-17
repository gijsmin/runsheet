import type { AppErrorCategory } from "@/lib/app-error";
import type { OutboxOperationType } from "./outbox-types";

/**
 * What the push runner does with a failed dispatch:
 * - retryable: bounded backoff, then try again (server-side idempotency via
 *   clientOperationId makes replays safe for every operation type)
 * - permanent: visible failure, manual retry only
 * - success_equivalent: the desired state already holds server-side — ack
 * - conflict: concurrent change needs domain-specific reconciliation
 * - needs_review: an operation id was replayed with a different payload
 *   (client bug signal) — never auto-retried
 * - auth: pause the queue until a valid session returns
 */
export type DispatchOutcome =
  | "retryable"
  | "permanent"
  | "success_equivalent"
  | "conflict"
  | "needs_review"
  | "auth";

export const CONNECTIVITY_CATEGORIES = [
  "offline",
  "poorConnection",
  "timeout",
] as const satisfies readonly AppErrorCategory[];

const CONNECTIVITY_CATEGORY_SET: ReadonlySet<AppErrorCategory> = new Set(
  CONNECTIVITY_CATEGORIES,
);

/**
 * The network being down is never the operation's fault, so these categories
 * retry forever and never count towards `MAX_DELIVERY_ATTEMPTS`.
 */
export const isConnectivityCategory = (category: AppErrorCategory): boolean =>
  CONNECTIVITY_CATEGORY_SET.has(category);

export const classifyDispatchError = (
  category: AppErrorCategory,
  operationType: OutboxOperationType,
  conflictReason: unknown = null,
): DispatchOutcome => {
  switch (category) {
    case "offline":
    case "poorConnection":
    case "timeout":
    case "rateLimited":
    case "serverFailure":
      return "retryable";
    case "unauthenticated":
    case "sessionExpired":
      return "auth";
    case "validation":
      return "permanent";
    case "notFound":
      // A unit the server has already dropped is the removal's desired end
      // state, not a failure — a partially-applied removal must be able to
      // replay. Anything else genuinely missing is a visible failure.
      return operationType === "ITEM_REMOVE"
        ? "success_equivalent"
        : "permanent";
    case "forbidden":
      // Permanent until the user's access changes; copy explains that.
      return "permanent";
    case "conflict":
      if (conflictReason === "IDEMPOTENCY_PAYLOAD_MISMATCH") {
        return "needs_review";
      }
      if (
        operationType === "CHECK_IN" &&
        conflictReason === "ALREADY_CHECKED_IN"
      ) {
        return "success_equivalent";
      }
      if (
        operationType === "ATTENDEE_UPDATE" &&
        conflictReason === "ATTENDEE_VERSION_MISMATCH"
      ) {
        return "conflict";
      }
      if (
        operationType === "ATTENDEE_RESTORE" ||
        operationType === "ATTENDEE_APPROVE" ||
        operationType === "ATTENDEE_DECLINE" ||
        operationType === "ITEM_ASSIGN" ||
        operationType === "ITEM_REMOVE" ||
        operationType === "ITEM_APPROVE" ||
        operationType === "ITEM_DECLINE" ||
        operationType === "ITEM_REVOKE" ||
        operationType === "ITEM_ISSUE" ||
        operationType === "ITEM_UNDO_ISSUE" ||
        operationType === "REMARK_CREATE" ||
        operationType === "REMARK_UPDATE"
      ) {
        // Domain rejection — e.g. an ASSIGNED_ITEM_INVALID_TRANSITION because
        // another operator moved the unit first, or an archived guestlist.
        // A visible failure the user retries or discards (discard rolls the
        // optimistic state back), not a client-bug quarantine.
        return "permanent";
      }
      return "needs_review";
    case "localDbFailure":
      return conflictReason === "CORRUPT_OUTBOX_DATA"
        ? "needs_review"
        : "retryable";
    case "migrationFailure":
    case "unknown":
      return "retryable";
  }
};
