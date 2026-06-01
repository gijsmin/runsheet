import type { AnyVariables, OperationResult } from "urql";
import { extractAppError } from "@/lib/app-error";

type MutationPayloadSelector<Data, Payload> = (
  data: Data | undefined,
) => Payload | null | undefined;

type MutationPayloadUnwrapper<Data, Variables extends AnyVariables, Payload> = (
  response: OperationResult<Data, Variables>,
) => Payload | undefined;

/** Converts a urql mutation result into either a selected payload or a thrown AppError. */
export function unwrapMutationPayload<
  Data,
  Variables extends AnyVariables = AnyVariables,
  Payload = unknown,
>(
  select: MutationPayloadSelector<Data, Payload>,
): MutationPayloadUnwrapper<Data, Variables, Payload>;

/** Converts a urql mutation result into either a selected payload or a thrown AppError. */
export function unwrapMutationPayload<
  Data,
  Variables extends AnyVariables = AnyVariables,
  Payload = unknown,
>(
  response: OperationResult<Data, Variables>,
  select: MutationPayloadSelector<Data, Payload>,
): Payload | undefined;

export function unwrapMutationPayload<
  Data,
  Variables extends AnyVariables = AnyVariables,
  Payload = unknown,
>(
  responseOrSelect:
    | OperationResult<Data, Variables>
    | MutationPayloadSelector<Data, Payload>,
  maybeSelect?: MutationPayloadSelector<Data, Payload>,
): MutationPayloadUnwrapper<Data, Variables, Payload> | Payload | undefined {
  if (typeof responseOrSelect === "function") {
    return (response) => unwrapMutationPayload(response, responseOrSelect);
  }

  const response = responseOrSelect;
  const appError = extractAppError(response.error);
  if (appError) throw appError;
  const select = maybeSelect;
  if (!select) return undefined;
  return select(response.data) ?? undefined;
}
