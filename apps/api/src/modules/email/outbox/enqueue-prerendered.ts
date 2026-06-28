import type { EmailOutboxMetadata, Repositories } from "@runsheet/database";
import { encryptOutboxBody } from "@runsheet/email/outbox/body-encryption";
import { buildRecipientHash } from "@runsheet/email/redaction";
import type { EmailConfig } from "../config";
import type { EnqueueEmailResult } from "./outbox.types";

/**
 * Enqueues an ALREADY-rendered email into the existing outbox — the same table,
 * worker, provider, dedupe, and retry path as system emails (the worker sends the
 * stored `subject`/`html`/`text` as-is). Unlike {@link enqueueEmail} it does not
 * render from a system template or consult the user preference catalog: it is for
 * event-context emails (e.g. `attendee_email`) whose body is produced by the
 * template render pipeline. Token-bearing bodies should be encrypted at rest
 * (`encryptBody`), matching the system path; the worker decrypts on send.
 */
export const enqueuePrerenderedEmail = async (
  repos: Repositories,
  config: EmailConfig,
  args: {
    /** Audit/lookup key for the outbox row (not a system template key). */
    templateKey: string;
    to: string;
    subject: string;
    html: string;
    text: string;
    encryptBody?: boolean;
    dedupeKey?: string | null;
    metadata?: EmailOutboxMetadata | null;
  },
): Promise<EnqueueEmailResult> => {
  const recipientHash = buildRecipientHash(args.to, config.recipientHashSecret);
  const html = args.encryptBody
    ? encryptOutboxBody(args.html, config.outboxBodyEncryptionKey)
    : args.html;
  const text = args.encryptBody
    ? encryptOutboxBody(args.text, config.outboxBodyEncryptionKey)
    : args.text;
  const { row, deduped } = await repos.emailOutbox.insertQueued({
    templateKey: args.templateKey,
    templateVersion: 1,
    recipientEmail: args.to,
    recipientHash,
    fromAddress: config.fromAddress,
    replyTo: config.replyTo,
    subject: args.subject,
    html,
    text,
    maxAttempts: config.maxAttempts,
    dedupeKey: args.dedupeKey ?? null,
    metadata: args.metadata ?? null,
  });
  return { status: "queued", id: row.id, deduped };
};
