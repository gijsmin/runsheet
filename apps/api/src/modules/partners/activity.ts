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

type PartnerActivityArgs = PartnerActivityBase & {
  type:
    | "partner.created"
    | "partner.updated"
    | "partner.archived"
    | "partner.restored"
    | "partner_contact.created"
    | "partner_contact.updated"
    | "partner_contact.archived";
  partnerId: string;
  partnerName: string;
  metadata?: Record<string, unknown>;
};

type PartnerContactActivityArgs = PartnerActivityBase & {
  type:
    | "partner_contact.created"
    | "partner_contact.updated"
    | "partner_contact.archived";
  partnerId: string;
  partnerName: string;
  contactId: string;
  metadata?: Record<string, unknown>;
};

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
  recordPartnerActivity(repos, { ...args, type: "partner.created" });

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
  recordPartnerActivity(repos, {
    ...args,
    type: "partner.updated",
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
  recordPartnerActivity(repos, { ...args, type: "partner.archived" });

/** Records `partner.restored`. */
export const recordPartnerRestored = (
  repos: Repositories,
  args: PartnerActivityBase & { partnerId: string; partnerName: string },
): Promise<void> =>
  recordPartnerActivity(repos, { ...args, type: "partner.restored" });

/** Records `partner_contact.created` against the partner; contact id in metadata. */
export const recordPartnerContactCreated = (
  repos: Repositories,
  args: PartnerActivityBase & {
    partnerId: string;
    partnerName: string;
    contactId: string;
  },
): Promise<void> =>
  recordPartnerContactActivity(repos, {
    ...args,
    type: "partner_contact.created",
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
  recordPartnerContactActivity(repos, {
    ...args,
    type: "partner_contact.updated",
    metadata: {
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
  recordPartnerContactActivity(repos, {
    ...args,
    type: "partner_contact.archived",
  });

const recordPartnerActivity = (
  repos: Repositories,
  args: PartnerActivityArgs,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: args.type,
    summary: args.partnerName,
    targetType: "partner",
    targetId: args.partnerId,
    ...(args.metadata ? { metadata: args.metadata } : {}),
  });

const recordPartnerContactActivity = (
  repos: Repositories,
  args: PartnerContactActivityArgs,
): Promise<void> =>
  recordPartnerActivity(repos, {
    ...args,
    metadata: {
      contactId: args.contactId,
      ...(args.metadata ?? {}),
    },
  });
