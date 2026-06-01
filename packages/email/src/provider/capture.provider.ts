import { randomUUID } from "node:crypto";
import type {
  CaptureProvider,
  MailSendInput,
  MailSendResult,
} from "./provider.types";

export type CaptureProviderOptions = {
  ringSize?: number;
  log?: (line: string) => void;
};

const DEFAULT_RING_SIZE = 1000;

type CapturedSend = MailSendInput & {
  capturedAt: Date;
  messageId: string;
};

/**
 * Stores sends in an in-memory ring buffer. The stdout log line carries only
 * redaction-safe fields (outboxId, subject/html/text lengths, message id).
 */
export const createCaptureProvider = (
  options: CaptureProviderOptions = {},
): CaptureProvider => {
  const ringSize = options.ringSize ?? DEFAULT_RING_SIZE;
  const log = options.log ?? ((_line: string) => {});
  const buffer: CapturedSend[] = [];

  const send = async (input: MailSendInput): Promise<MailSendResult> => {
    const messageId = `capture:${randomUUID()}`;
    const captured: CapturedSend = {
      ...input,
      capturedAt: new Date(),
      messageId,
    };
    buffer.push(captured);
    if (buffer.length > ringSize) buffer.shift();
    log(
      JSON.stringify({
        msg: "email_capture_send",
        outboxId: input.outboxId,
        messageId,
        subjectLength: input.subject.length,
        htmlLength: input.html.length,
        textLength: input.text.length,
        toLength: input.to.length,
      }),
    );
    return { ok: true, messageId };
  };

  return {
    kind: "capture",
    send,
    getCaptured: () => buffer.slice(),
    clearCaptured: () => {
      buffer.length = 0;
    },
  };
};
