import type { Partner, PartnerContact } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import {
  type MembershipAccess,
  requireWorkspacePermission,
} from "@/modules/workspaces/members/access";

export type LoadedPartner = {
  partner: Partner;
  workspaceId: string;
};

export type LoadedContact = {
  contact: PartnerContact;
  partner: Partner;
  workspaceId: string;
  access: MembershipAccess;
};

/**
 * Loads a partner by id and derives its workspace context. Returns null when the
 * partner is missing or (unless `includeDeleted`) soft-deleted. Archived partners
 * are returned. Workspace context is always taken from the loaded partner row,
 * never from client input or a contact's denormalized `workspace_id`.
 */
export const loadPartner = async (
  ctx: GraphQLContext,
  partnerId: string,
  options?: { includeDeleted?: boolean },
): Promise<LoadedPartner | null> => {
  const partner = ctx.loaders
    ? await ctx.loaders.partnerById.load(partnerId)
    : await ctx.repos.partners.findById(partnerId);
  if (!partner) return null;
  if (!options?.includeDeleted && partner.deletedAt !== null) return null;
  return { partner, workspaceId: partner.workspaceId };
};

/**
 * Resolves a partner by id, asserts the partner -> workspace ownership chain, and
 * requires the given workspace-scoped permission. Throws `NOT_FOUND` when the
 * partner is missing or soft-deleted (anti-enumeration); non-members get
 * `NOT_FOUND` and members missing the key get `FORBIDDEN` via
 * `requireWorkspacePermission`. Archived partners remain resolvable. Reused by
 * the read queries and (in Tasks 07/08) the partner/contact mutations.
 */
export const requirePartnerAccess = async (
  ctx: GraphQLContext,
  partnerId: string,
  requiredKey: string,
  options?: { includeDeleted?: boolean },
): Promise<LoadedPartner & { access: MembershipAccess }> => {
  const loaded = await loadPartner(ctx, partnerId, options);
  if (!loaded) {
    throw new ApiError("NOT_FOUND", "Partner not found");
  }
  const access = await requireWorkspacePermission(
    ctx,
    loaded.workspaceId,
    requiredKey,
  );
  return { ...loaded, access };
};

/**
 * Resolves a partner contact by id and asserts the contact -> partner ->
 * workspace ownership chain. Throws `NOT_FOUND` when the contact is missing or
 * soft-deleted (anti-enumeration). The workspace is always derived from the
 * loaded *partner* row (`loadPartner`), never the contact's denormalized
 * `workspace_id` or client input, then `requireWorkspacePermission` enforces the
 * given key. Reused by the contact mutations (Task 08).
 */
export const requireContactAccess = async (
  ctx: GraphQLContext,
  contactId: string,
  requiredKey: string,
): Promise<LoadedContact> => {
  const contact = await ctx.repos.partnerContacts.findById(contactId);
  if (!contact || contact.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", "Partner contact not found");
  }
  const loaded = await loadPartner(ctx, contact.partnerId);
  if (!loaded) {
    throw new ApiError("NOT_FOUND", "Partner contact not found");
  }
  const access = await requireWorkspacePermission(
    ctx,
    loaded.workspaceId,
    requiredKey,
  );
  return {
    contact,
    partner: loaded.partner,
    workspaceId: loaded.workspaceId,
    access,
  };
};
