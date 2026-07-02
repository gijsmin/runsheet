import type { AnyVariables, OperationResult } from "urql";
import { extractAppError } from "@/lib/app-error";

type MutationPayloadSelector<Data, Payload> = (
  data: Data | undefined,
) => Payload | null | undefined;

type MutationPayloadUnwrapper<Data, Variables extends AnyVariables, Payload> = (
  response: OperationResult<Data, Variables>,
) => Payload | undefined;

/** Converts a urql mutation result into either a selected payload or a thrown AppError. */
export const unwrapMutationPayload =
  <Data, Variables extends AnyVariables = AnyVariables, Payload = unknown>(
    select: MutationPayloadSelector<Data, Payload>,
  ): MutationPayloadUnwrapper<Data, Variables, Payload> =>
  (response) => {
    const appError = extractAppError(response.error);
    if (appError) throw appError;
    return select(response.data) ?? undefined;
  };
