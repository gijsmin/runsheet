import {
  type Exchange,
  type Operation,
  type OperationContext,
  type OperationResult,
  makeOperation,
} from "urql";
import { filter, fromPromise, fromValue, map, mergeMap, pipe } from "wonka";
import { isCsrfValidationFailedGraphQLError } from "@/lib/app-error";
import { ensureCsrfBootstrap } from "@/lib/csrf";

type CsrfRetryContext = OperationContext & { csrfRetried?: boolean };

const wasCsrfRetried = (operation: Operation): boolean =>
  (operation.context as CsrfRetryContext).csrfRetried === true;

/** True when a result failed CSRF validation and has not yet been replayed once. */
export const isCsrfRetryableResult = (result: OperationResult): boolean =>
  (result.error?.graphQLErrors.some(isCsrfValidationFailedGraphQLError) ??
    false) &&
  !wasCsrfRetried(result.operation);

/**
 * On a `CSRF_VALIDATION_FAILED` result, re-bootstraps the CSRF token (the 403
 * is caused by a missing cookie, which `ensureCsrfBootstrap` refetches) and
 * replays the operation exactly once. The replay carries a context flag so a
 * second failure surfaces to the caller instead of looping. Placed below
 * `authExchange` so it inspects fetch results before the session-recovery path —
 * a CSRF 403 is not a session failure and must not trigger `/auth/refresh` or
 * sign-out.
 */
export const csrfRetryExchange: Exchange =
  ({ forward, client }) =>
  (operations$) =>
    pipe(
      forward(operations$),
      mergeMap((result) => {
        if (!isCsrfRetryableResult(result)) return fromValue(result);
        const replayContext: CsrfRetryContext = {
          ...result.operation.context,
          csrfRetried: true,
        };
        return pipe(
          fromPromise(ensureCsrfBootstrap()),
          map(() => {
            client.reexecuteOperation(
              makeOperation(
                result.operation.kind,
                result.operation,
                replayContext,
              ),
            );
            return result;
          }),
          // Drop the original failed result; the replay emits a fresh one.
          filter(() => false),
        );
      }),
    );
