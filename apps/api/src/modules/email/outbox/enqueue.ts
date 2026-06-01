import type { Repositories } from "@runsheet/database";
import { encryptOutboxBody } from "@runsheet/email/outbox/body-encryption";
import { buildRecipientHash } from "@runsheet/email/redaction";
import { registry } from "@runsheet/email/registry";
import type { TemplateKey } from "@runsheet/email/types";
import type { EmailConfig } from "../config";
import {
  type EmailPreferenceCatalogEntry,
  getEmailPreferenceByTemplateKey,
} from "../preferences/catalog";
import { createUnsubscribeToken } from "../unsubscribe/token";
import type { EnqueueEmailInput, EnqueueEmailResult } from "./outbox.types";

/**
 * Renders an email synchronously and inserts a queued outbox row. Intended to
 * run inside `ctx.db.transaction(async ({ repos }) => …)`. Render or insert
 * failures throw; the caller decides whether to swallow (best-effort) or let
 * the transaction roll back (critical).
 */
export const enqueueEmail = async (
  repos: Repositories,
  config: EmailConfig,
  args: EnqueueEmailInput & { to: string },
): Promise<EnqueueEmailResult> => {
  const preferenceEntry = getEmailPreferenceByTemplateKey(
    args.input.templateKey,
  );
  if (!preferenceEntry && args.input.templateKey.startsWith("system.")) {
    throw new Error(
      `No email preference catalog entry for template "${args.input.templateKey}"`,
    );
  }
  if (preferenceEntry && !preferenceEntry.mandatory) {
    if (!args.recipientUserId) {
      throw new Error(
        `Configurable email "${preferenceEntry.emailType}" requires recipientUserId`,
      );
    }
    const enabled = await repos.emailPreferences.isEnabledForUser({
      userId: args.recipientUserId,
      emailType: preferenceEntry.emailType,
    });
    if (!enabled) {
      return { status: "skipped", reason: "preference_disabled" };
    }
  }

  const { renderEmail } = await import("@runsheet/email/render");
  const footerLinks = buildFooterLinks(config, preferenceEntry, {
    recipientUserId: args.recipientUserId,
  });
  const rendered = await renderEmail(args.input, { footerLinks });
  const recipientHash = buildRecipientHash(args.to, config.recipientHashSecret);
  const entry = registry[args.input.templateKey as TemplateKey];
  const containsTokenUrl =
    entry?.containsTokenUrl === true || Boolean(footerLinks.unsubscribeUrl);
  const html = containsTokenUrl
    ? encryptOutboxBody(rendered.html, config.outboxBodyEncryptionKey)
    : rendered.html;
  const text = containsTokenUrl
    ? encryptOutboxBody(rendered.text, config.outboxBodyEncryptionKey)
    : rendered.text;
  const { row, deduped } = await repos.emailOutbox.insertQueued({
    templateKey: args.input.templateKey,
    templateVersion: rendered.version,
    recipientEmail: args.to,
    recipientHash,
    fromAddress: config.fromAddress,
    replyTo: config.replyTo,
    subject: rendered.subject,
    html,
    text,
    maxAttempts: config.maxAttempts,
    dedupeKey: args.dedupeKey ?? null,
    metadata: args.metadata ?? null,
  });
  return { status: "queued", id: row.id, deduped };
};

const buildFooterLinks = (
  config: EmailConfig,
  entry: EmailPreferenceCatalogEntry | null,
  args: { recipientUserId: string | undefined },
) => {
  const managePreferencesUrl = buildManagePreferencesUrl(
    config.dashboardOrigin,
  );
  const unsubscribeUrl =
    entry && !entry.mandatory && args.recipientUserId
      ? buildUnsubscribeUrl(config, {
          recipientUserId: args.recipientUserId,
          emailType: entry.emailType,
        })
      : undefined;
  return unsubscribeUrl
    ? { managePreferencesUrl, unsubscribeUrl }
    : { managePreferencesUrl };
};

const buildManagePreferencesUrl = (dashboardOrigin: string): string => {
  const url = new URL("/workspaces", dashboardOrigin);
  url.searchParams.set("account", "notifications");
  return url.toString();
};

const buildUnsubscribeUrl = (
  config: EmailConfig,
  args: { recipientUserId: string; emailType: string },
): string => {
  const token = createUnsubscribeToken(
    { v: 1, uid: args.recipientUserId, type: args.emailType },
    config.unsubscribeTokenSecret,
  );
  const url = new URL("/email/unsubscribe", config.publicApiOrigin);
  url.searchParams.set("token", token);
  return url.toString();
};
