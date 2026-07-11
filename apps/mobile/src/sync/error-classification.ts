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

export const classifyDispatchError = (
  category: AppErrorCategory,
  operationType: OutboxOperationType,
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
    case "notFound":
      return "permanent";
    case "forbidden":
      // Permanent until the user's access changes; copy explains that.
      return "permanent";
    case "conflict":
      // With operation-id replays the server never returns CONFLICT for a
      // resend of the same action, so CONFLICT means a real concurrent state:
      // check-in → someone already checked them in (desired state holds);
      // update → version conflict to reconcile; create → the operation id was
      // reused with a different payload (client bug).
      switch (operationType) {
        case "CHECK_IN":
        case "CHECK_IN_UNDO":
          return "success_equivalent";
        case "ATTENDEE_UPDATE":
          return "conflict";
        case "ATTENDEE_CREATE":
          return "needs_review";
      }
      break;
    case "localDbFailure":
    case "migrationFailure":
    case "unknown":
      return "retryable";
  }
};
