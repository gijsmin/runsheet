import { Resend } from "resend";
import { classifyError } from "./classify-error";
import type {
  MailProvider,
  MailSendInput,
  MailSendResult,
} from "./provider.types";

export type ResendProviderOptions = {
  apiKey: string;
};

/**
 * Resend HTTPS provider. Uses the SDK's `idempotencyKey` request option, set
 * to the outbox row id so retried sends are deduplicated server-side.
 */
export const createResendProvider = (
  options: ResendProviderOptions,
): MailProvider => {
  const client = new Resend(options.apiKey);

  const send = async (input: MailSendInput): Promise<MailSendResult> => {
    try {
      const response = await client.emails.send(
        {
          from: input.from,
          to: input.to,
          ...(input.replyTo ? { replyTo: input.replyTo } : {}),
          subject: input.subject,
          html: input.html,
          text: input.text,
        },
        { idempotencyKey: input.outboxId },
      );
      if (response.error) {
        return { ok: false, error: classifyError(response.error) };
      }
      const messageId =
        response.data && typeof response.data.id === "string"
          ? response.data.id
          : null;
      return { ok: true, messageId };
    } catch (err) {
      return { ok: false, error: classifyError(err) };
    }
  };

  return {
    kind: "resend",
    send,
  };
};
