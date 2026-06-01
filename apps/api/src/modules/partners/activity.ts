import type {
  PartnerContactStatus,
  PartnerType,
  Repositories,
} from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

type PartnerActivityBase = {
  workspaceId: string;
  actorUserId: string;
};

type BoundedDelta<T> = { from: T; to: T };

// Builds `{ field: { changed: true } }` entries. Free-text / PII fields
// (name, email, email_domain, phone, notes, role, website) record only that
// they changed — never their raw values. The activity metadata denylist checks
// key names, not values, so this value-level discipline is enforced here.
const freeTextChanged = (
  fields: readonly string[],
): Record<string, { changed: true }> =>
  Object.fromEntries(fields.map((field) => [field, { changed: true }]));

/** Records `partner.created` (target type `partner`). */
export const recordPartnerCreated = (
  repos: Repositories,
  args: PartnerActivityBase & { partnerId: string; partnerName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "partner.created",
    summary: args.partnerName,
    targetType: "partner",
    targetId: args.partnerId,
  });

/** Records `partner.updated` with a bounded `type` delta and changed-free-text markers. */
export const recordPartnerUpdated = (
  repos: Repositories,
  args: PartnerActivityBase & {
    partnerId: string;
    partnerName: string;
    typeChange?: BoundedDelta<PartnerType>;
    changedFields?: readonly string[];
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "partner.updated",
    summary: args.partnerName,
    targetType: "partner",
    targetId: args.partnerId,
    metadata: {
      ...(args.typeChange ? { type: args.typeChange } : {}),
      ...freeTextChanged(args.changedFields ?? []),
    },
  });

/** Records `partner.archived`. */
export const recordPartnerArchived = (
  repos: Repositories,
  args: PartnerActivityBase & { partnerId: string; partnerName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "partner.archived",
    summary: args.partnerName,
    targetType: "partner",
    targetId: args.partnerId,
  });

/** Records `partner.restored`. */
export const recordPartnerRestored = (
  repos: Repositories,
  args: PartnerActivityBase & { partnerId: string; partnerName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "partner.restored",
    summary: args.partnerName,
    targetType: "partner",
    targetId: args.partnerId,
  });

/** Records `partner_contact.created` against the partner; contact id in metadata. */
export const recordPartnerContactCreated = (
  repos: Repositories,
  args: PartnerActivityBase & {
    partnerId: string;
    partnerName: string;
    contactId: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "partner_contact.created",
    summary: args.partnerName,
    targetType: "partner",
    targetId: args.partnerId,
    metadata: { contactId: args.contactId },
  });

/**
 * Records `partner_contact.updated`. Also used for contact restore (status
 * delta) and set-primary (is_primary delta). Free-text edits pass through
 * `changedFields` as `{ changed: true }` only.
 */
export const recordPartnerContactUpdated = (
  repos: Repositories,
  args: PartnerActivityBase & {
    partnerId: string;
    partnerName: string;
    contactId: string;
    statusChange?: BoundedDelta<PartnerContactStatus>;
    primaryChange?: BoundedDelta<boolean>;
    changedFields?: readonly string[];
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "partner_contact.updated",
    summary: args.partnerName,
    targetType: "partner",
    targetId: args.partnerId,
    metadata: {
      contactId: args.contactId,
      ...(args.statusChange ? { status: args.statusChange } : {}),
      ...(args.primaryChange ? { isPrimary: args.primaryChange } : {}),
      ...freeTextChanged(args.changedFields ?? []),
    },
  });

/** Records `partner_contact.archived`. */
export const recordPartnerContactArchived = (
  repos: Repositories,
  args: PartnerActivityBase & {
    partnerId: string;
    partnerName: string;
    contactId: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "partner_contact.archived",
    summary: args.partnerName,
    targetType: "partner",
    targetId: args.partnerId,
    metadata: { contactId: args.contactId },
  });
