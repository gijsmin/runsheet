import { useCallback } from "react";
import { useMutation } from "urql";
import { SendAttendeeTemplateEmailMutation } from "@/graphql/mutations/send-attendee-template-email";

export type SendAttendeeEmailOutcome =
  | { ok: true }
  | { ok: false; message: string | null };

/**
 * Runs the `sendAttendeeTemplateEmail` mutation for a saved attendee_email
 * template + attendee. Maps the typed status to a simple ok/error outcome the
 * dialog turns into a toast (QUEUED → success; any other status or transport
 * error → the friendly message).
 */
export const useSendAttendeeTemplateEmail = () => {
  const [{ fetching }, send] = useMutation(SendAttendeeTemplateEmailMutation);
  const run = useCallback(
    async (
      templateId: string,
      attendeeId: string,
    ): Promise<SendAttendeeEmailOutcome> => {
      const result = await send({ templateId, attendeeId });
      const payload = result.data?.sendAttendeeTemplateEmail;
      if (result.error || !payload) {
        return { ok: false, message: result.error?.message ?? null };
      }
      return payload.status === "QUEUED"
        ? { ok: true }
        : { ok: false, message: payload.message };
    },
    [send],
  );
  return { fetching, run };
};
